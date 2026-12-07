import Papa from "papaparse";
import {
  assertStructure,
  catalogSchema,
  projectSchema,
  type Project,
  type TalkgroupCatalog,
} from "../domain/model";
import { safeLogo, sanitizeSvg } from "./sanitize";

export function migrateProject(raw: unknown): Project {
  if (!raw || typeof raw !== "object")
    throw new Error("Ungültige Projektdatei.");
  const data = raw as Record<string, unknown>;
  if (data.format !== "FunkPlanBOS")
    throw new Error("Diese Datei ist kein FunkPlan-BOS-Projekt.");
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
  name.replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^-|-$/g, "") ||
  "FunkPlan-BOS";
export const saveProject = (p: Project) =>
  download(
    JSON.stringify(p, null, 2),
    filename(p.metadata.title) + ".funkplan.json",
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
