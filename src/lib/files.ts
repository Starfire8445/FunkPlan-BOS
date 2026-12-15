import { defaultSymbol, symbolByReference } from "../domain/symbols";
import Papa from "papaparse";
import { z } from "zod";
import {
  LAYOUT_REVISION,
  assertStructure,
  catalogSchema,
  normalizeDocumentPurpose,
  projectSchema,
  type Project,
  type TalkgroupCatalog,
} from "../domain/model";
import { viewSchema, type ApplicationSettings } from "../domain/model";
import { safeLogo, sanitizeSvg } from "./sanitize";
import { autoLayout } from "../domain/layout";
import { strengthParts } from "../domain/strength";

export function migrateProject(raw: unknown): Project {
  if (!raw || typeof raw !== "object")
    throw new Error("Ungültige Projektdatei.");
  const data = raw as Record<string, unknown>;
  if (data.format !== "FunkPlanBOS")
    throw new Error("Diese Datei ist kein FEplan-Projekt.");
  if (data.version !== 1)
    throw new Error(
      `Projektversion ${String(data.version)} wird nicht unterstützt. Bitte eine passende Anwendungsversion verwenden.`,
    );
  const parsed = projectSchema.safeParse(data);
  if (!parsed.success)
    throw new Error(
      "Die Projektdatei ist unvollständig oder enthält ungültige Daten: " +
        parsed.error.issues[0]?.path.join("."),
    );
  const p = parsed.data;
  p.ownSymbols = p.ownSymbols.map((s) => ({ ...s, svg: sanitizeSvg(s.svg) }));
  p.metadata.logo = safeLogo(p.metadata.logo);
  assertStructure(p);
  for (const n of p.nodes) {
    if (!n.strengthParts && n.strength) {
      const parts = strengthParts(n),
        values = n.strength.split("/").map(Number);
      if (
        parts &&
        parts.leaders + parts.groupLeaders + parts.crew === values.at(-1)
      )
        n.strengthParts = parts;
    }
  }
  const rawView = data.view as Record<string, unknown> | undefined;
  if (rawView?.compactLayout === undefined && p.nodes.length) {
    for (const n of p.nodes) {
      const old =
        n.kind === "Stabsstelle"
          ? "1.1"
          : n.kind === "Kräftesammelstelle"
            ? "1.6"
            : n.kind === "Fahrzeug"
              ? "1.3"
              : "";
      if (old && n.symbolId === symbolByReference(old))
        n.symbolId = defaultSymbol(n.kind);
    }
  }
  if (p.layoutRevision < 3)
    for (const n of p.nodes) {
      n.shortName = [
        ...new Set([n.shortName, n.callsign].filter((v) => v.trim())),
      ].join(" · ");
      n.callsign = "";
    }
  if (p.layoutRevision < LAYOUT_REVISION) {
    p.positions = autoLayout(p, undefined, true);
    p.layoutRevision = LAYOUT_REVISION;
  }
  return p;
}
export function parseProject(input: string): Project {
  if (input.length > 30 * 1024 * 1024)
    throw new Error("Die Projektdatei ist größer als 30 MB.");
  try {
    return migrateProject(JSON.parse(input));
  } catch (e) {
    if (e instanceof SyntaxError)
      throw new Error("Die Datei enthält kein gültiges JSON.");
    throw e;
  }
}
export function download(
  data: BlobPart,
  filename: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export const filename = (name: string) =>
  name.replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^-|-$/g, "") || "FEplan";
export const saveProject = (p: Project) =>
  download(
    JSON.stringify(p, null, 2),
    filename(p.metadata.title) + ".feplan.json",
  );
export async function readTextFile(file: File, max = 30 * 1024 * 1024) {
  if (file.size > max) throw new Error("Die Datei ist zu groß.");
  return file.text();
}
export function parseCatalog(input: string, csv = false): TalkgroupCatalog {
  if (csv) {
    const parsed = Papa.parse<Record<string, string>>(input, {
      header: true,
      skipEmptyLines: true,
    });
    if (parsed.errors.length)
      throw new Error(
        "CSV konnte nicht gelesen werden: " + parsed.errors[0].message,
      );
    return catalogSchema.parse({
      format: "FunkPlanBOS-Talkgroups",
      version: 1,
      title: "CSV-Import",
      updated: new Date().toISOString(),
      entries: parsed.data.map((r, i) => ({
        id: r.id || `import-${i}-${r.name}`,
        name: r.name,
        mode: r.mode || "TMO",
        category: r.category || "Import",
        region: r.region || "",
        organization: r.organization || "",
        quickDial: r.quickDial || "",
        source: r.source || "Eigener CSV-Import",
        note: r.note || "",
        own: true,
      })),
    });
  }
  return catalogSchema.parse(JSON.parse(input));
}
const settingsSchema = z.object({
  service: z.string().max(1000),
  author: z.string().max(1000),
  logo: z.string().max(3 * 1024 * 1024),
  paper: z.enum(["A4", "A3", "A2", "A1", "A0"]),
  orientation: z.enum(["landscape", "portrait"]),
  view: viewSchema.optional(),
  purpose: z.string().max(1000).transform(normalizeDocumentPurpose).optional(),
  revision: z.string().max(1000).optional(),
  status: z.string().max(1000).optional(),
  planNumber: z.string().max(1000).optional(),
});
export function saveSettings(settings: ApplicationSettings) {
  download(
    JSON.stringify(
      { format: "FEplan-Settings", version: 1, settings },
      null,
      2,
    ),
    "FEplan-Vorgaben.json",
  );
}
export function parseSettings(text: string): ApplicationSettings {
  const parsed = z
    .object({
      format: z.enum(["FEplan-Settings", "FunkPlanBOS-Settings"]),
      version: z.literal(1),
      settings: settingsSchema,
    })
    .safeParse(JSON.parse(text));
  if (!parsed.success) throw new Error("Keine gültige FEplan-Vorgabendatei.");
  return { ...parsed.data.settings, logo: safeLogo(parsed.data.settings.logo) };
}
