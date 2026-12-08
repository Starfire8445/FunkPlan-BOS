import { z } from "zod";
import type { SymbolDefinition } from "./model";
import { escapeXml as esc } from "../lib/sanitize";
export const organizations = {
  Feuerwehr: "#fa1919",
  Führung: "#fafa00",
  THW: "#0055cc",
  Hilfsorganisation: "#ffffff",
  Polizei: "#008b45",
  Bundeswehr: "#996633",
  "Sonstige Gefahrenabwehr": "#ff9900",
  Neutral: "#ffffff",
} as const;
export const builderSchema = z.object({
  base: z.enum(["1.1", "1.2", "1.3", "1.6"]),
  organization: z.enum([
    "Feuerwehr",
    "Führung",
    "THW",
    "Hilfsorganisation",
    "Polizei",
    "Bundeswehr",
    "Sonstige Gefahrenabwehr",
    "Neutral",
  ]),
  marker: z.enum([
    "",
    "Trupp",
    "Staffel",
    "Gruppe",
    "Zug",
    "Bereitschaft",
    "Abteilung",
  ]),
  leadership: z.boolean(),
  logistics: z.boolean(),
  label: z.string().max(24),
  supplements: z.array(z.string()).max(2),
});
export type BuilderConfig = z.infer<typeof builderSchema>;
export const defaultBuilder: BuilderConfig = {
  base: "1.1",
  organization: "Feuerwehr",
  marker: "",
  leadership: false,
  logistics: false,
  label: "",
  supplements: [],
};
const inner = (svg: string) =>
  svg
    .replace(/^[\s\S]*?<svg\b[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/\s+id="[^"]*"/g, "");
export function generateTacticalSymbol(
  input: BuilderConfig,
  symbols: SymbolDefinition[],
): string {
  const c = builderSchema.parse(input),
    base = symbols.find((s) => s.reference === c.base);
  if (!base)
    throw new Error("Das benötigte BBK-Grundzeichen ist nicht verfügbar.");
  const fill = organizations[c.organization],
    ink =
      c.organization === "THW" || c.organization === "Bundeswehr"
        ? "#fff"
        : "#111";
  let baseBody = inner(base.svg).replace(
    /fill="#fff(?:fff)?"/gi,
    `fill="${fill}"`,
  );
  const region =
    /<g[^>]*id="Flächige_Fülung"[^>]*>([\s\S]*?)<\/g>/.exec(base.svg)?.[1] ||
    "";
  const top =
    c.base === "1.1" || c.base === "1.3" ? 17 : c.base === "1.2" ? 2 : 5;
  const bottom =
    c.base === "1.1" || c.base === "1.3" ? 74 : c.base === "1.2" ? 88 : 85;
  const clip = region.replace(/\s+id="[^"]*"/g, "");
  let body = `<defs><clipPath id="builder-shape">${clip}</clipPath></defs>${baseBody}`;
  if (c.leadership)
    body += `<rect x="0" y="${top}" width="91" height="9" fill="#111" clip-path="url(#builder-shape)"/>`;
  if (c.logistics)
    body += `<rect x="0" y="${bottom - 8}" width="91" height="9" fill="#111" clip-path="url(#builder-shape)"/>`;
  c.supplements.forEach((id, i) => {
    const s = symbols.find((s) => s.id === id && s.reference.startsWith("4."));
    if (!s)
      throw new Error(
        "Als Zusatzzeichen sind die BBK-Fachaufgaben vorgesehen.",
      );
    const x = c.supplements.length === 2 ? 18 + i * 27 : 26;
    const overlay = inner(s.svg).replace(/<g\b/g, `<g fill="${ink}"`);
    body += `<svg x="${x}" y="${c.label ? 29 : 28}" width="${c.supplements.length === 2 ? 28 : 39}" height="${c.label ? 25 : 36}" viewBox="0 0 90.709 90.709">${overlay}</svg>`;
  });
  const lines = c.label.match(/.{1,12}/gu) || [];
  lines.forEach((line, i) => {
    body += `<text x="45.35" y="${c.supplements.length ? 62 + i * 10 : 47 + i * 13}" font-family="Arial,Helvetica,sans-serif" font-size="${line.length > 8 ? 8 : 13}" text-anchor="middle" fill="${ink}">${esc(line)}</text>`;
  });
  const dot = (x: number, y: number) =>
    `<circle cx="${x}" cy="${y}" r="2.4" fill="#111"/>`;
  if (c.marker === "Trupp") body += dot(45.35, -7);
  if (c.marker === "Staffel") body += dot(45.35, -12) + dot(45.35, -5);
  if (c.marker === "Gruppe") body += dot(40, -7) + dot(51, -7);
  if (c.marker === "Zug") body += dot(35, -7) + dot(45.35, -7) + dot(56, -7);
  if (c.marker === "Bereitschaft" || c.marker === "Abteilung")
    body += `<text x="45.35" y="-3" font-family="Arial" font-size="14" text-anchor="middle">${c.marker === "Bereitschaft" ? "I" : "II"}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -18 90.709 108.709"><metadata>Eigene Kombination aus Grund- und Zusatzzeichen nach BBK/BABZ. ${esc(c.organization)}</metadata>${body}</svg>`;
}
export function presetDefinitions(
  symbols: SymbolDefinition[],
): SymbolDefinition[] {
  const configs: [string, string, Partial<BuilderConfig>][] = [
    [
      "staff",
      "Stabsstelle",
      { base: "1.6", organization: "Führung", label: "Stab" },
    ],
    [
      "assembly",
      "Kräftesammelstelle",
      { base: "1.6", organization: "Führung", label: "KS" },
    ],
    ["vehicle", "Fahrzeug – Grundzeichen", { base: "1.3" }],
    [
      "hlf",
      "Hilfeleistungs-Löschgruppenfahrzeug – Grundzeichen",
      { base: "1.3", organization: "Feuerwehr", label: "HLF" },
    ],
    ["staffel", "Staffel – Grundzeichen", { marker: "Staffel" }],
    ["group", "Gruppe – Grundzeichen", { marker: "Gruppe" }],
    ["platoon", "Zug – Grundzeichen", { marker: "Zug" }],
    ["troop", "Trupp – Grundzeichen", { marker: "Trupp" }],
    [
      "advisor",
      "Fachberater – Grundzeichen",
      { base: "1.2", organization: "Führung", label: "FB" },
    ],
    [
      "formation",
      "Organisationselement – Grundzeichen",
      { organization: "Neutral" },
    ],
  ];
  if (!symbols.some((s) => s.reference === "1.1")) return [];
  return configs.map(([id, label, config]) => ({
    id: "preset-" + id,
    label,
    category: "Grundauswahl",
    keywords: [label],
    reference: "",
    source: "Zusammengestellt aus BBK/BABZ-Grundzeichen",
    license: "BBK-Quellenhinweise siehe Quellen & Hilfe",
    svg:
      id === "assembly" && symbols.some((s) => s.reference === "D.2.1")
        ? symbols
            .find((s) => s.reference === "D.2.1")!
            .svg.replace(
              "</svg>",
              '<text x="45.35" y="51" font-family="Arial" font-size="16" text-anchor="middle">KS</text></svg>',
            )
        : generateTacticalSymbol({ ...defaultBuilder, ...config }, symbols),
  }));
}
