import type { CatalogEntry, TalkgroupCatalog } from "./model";
import regions from "../assets/regions-nrw.json";
const source =
  "IdF NRW: Nutzungskonzept Rufgruppen nichtpolizeiliche Gefahrenabwehr NRW, Version 4.1, 05.10.2026; Taschenkarte Digitalfunk 10/2026";
function entry(
  name: string,
  mode: CatalogEntry["mode"],
  quickDial: string,
  category: string,
  note = "",
): CatalogEntry {
  return {
    id: `nrw-${mode}-${name}`,
    name,
    mode,
    quickDial,
    category,
    region: "NRW",
    organization: "BOS",
    source,
    note,
    own: false,
  };
}
const range = (
  start: number,
  end: number,
  create: (n: number) => CatalogEntry,
) => Array.from({ length: end - start + 1 }, (_, i) => create(start + i));
export const baseCatalog: TalkgroupCatalog = {
  format: "FunkPlanBOS-Talkgroups",
  version: 1,
  title: "NRW – dokumentierter Auszug",
  updated: "2026-10-05",
  entries: [
    ...regions.flatMap((region) => {
      const standard = [
        ["Anruf", "01", "Anruf"],
        ["BOS", "02", "BOS"],
        ["Fw", "03", "Feuerwehr"],
        ["RD", "04", "Rettungsdienst"],
        ["HiOrg", "05", "Hilfsorganisationen"],
      ];
      const entries: CatalogEntry[] = standard.map(([suffix, dial, title]) => ({
        ...entry(
          `${region.code}_${suffix}`,
          "TMO",
          region.prefix + dial,
          "Regional · " + title,
        ),
        region: region.name,
        organization:
          suffix === "Fw"
            ? "Feuerwehr"
            : suffix === "RD"
              ? "Rettungsdienst"
              : "BOS",
        displayName: `${region.name} · ${title}`,
        aliases: [region.name, title, region.code],
      }));
      // Das Konzept belegt einen Grundstock von elf Poolgruppen für kreisfreie Städte.
      // Zusätzliche Kontingente werden nicht aus unbekannten Werkfeuerwehrzahlen abgeleitet.
      if (region.type === "city") {
        const last = region.code === "DU" ? 26 : 20;
        entries.push(
          ...range(10, last, (n) => ({
            ...entry(
              `${region.code}_${n}`,
              "TMO",
              region.prefix + n,
              "Regional · Pool",
              region.code === "DU" && n > 20
                ? "Lokale Ergänzung Duisburg bis DU_26 gemäß Projektvorgabe."
                : "Dokumentiertes Grundkontingent; örtliche Zusatzgruppen können ergänzt werden.",
            ),
            region: region.name,
            displayName: `${region.name} · ${n}`,
            aliases: [region.name, `${region.name} ${n}`],
            organization: "BOS",
          })),
        );
      }
      return entries;
    }),
    ...range(9701, 9760, (n) =>
      entry(
        `NRW_RTZ_${n}`,
        "TMO",
        String(n),
        "Überregional · ad hoc",
        "Regional taktisch-betriebliche Zusammenarbeit; Nutzung nach geltendem Betriebskonzept.",
      ),
    ),
    ...range(9801, 9860, (n) =>
      entry(
        `NRW_ZBV_${n}`,
        "TMO",
        String(n),
        "Überregional · planbar",
        "Zuweisung und Abstimmung erforderlich.",
      ),
    ),
    ...range(8301, 8360, (n) =>
      entry(`TBZ_${n}_BOS`, "TMO", String(n), "BOS-Zusammenarbeit"),
    ),
    ...range(307, 316, (n) => entry(`${n}_F*`, "DMO", String(n), "Feuerwehr")),
    ...range(403, 404, (n) =>
      entry(`${n}_K*`, "DMO", String(n), "Katastrophenschutz"),
    ),
    ...range(603, 607, (n) =>
      entry(`${n}_R*`, "DMO", String(n), "Rettungsdienst"),
    ),
    ...range(214, 228, (n) =>
      entry(`${n}_TBZ*`, "DMO", String(n), "BOS-Zusammenarbeit"),
    ),
    entry("Marsch*", "DMO", "390", "Sonderlagen"),
    ...[381, 384, 387, 388].map((n, i) =>
      entry(
        `${n}_OV_${["1", "4", "A", "B"][i]}*`,
        "DMO",
        String(n),
        "Objektfunk",
        i < 2 ? "DMO-1A-Repeater" : "DMO-1B-Repeater",
      ),
    ),
    ...range(101, 110, (n) =>
      entry(
        `OV_${n}_TMOa`,
        "TMOa",
        String(n),
        "Objektfunk",
        "Nur innerhalb einer passenden autarken Objektfunkzelle.",
      ),
    ),
    ...range(201, 210, (n) =>
      entry(
        `OV_${n}_TMOa`,
        "TMOa",
        String(n),
        "Objektfunk",
        "Nur innerhalb einer passenden autarken Objektfunkzelle.",
      ),
    ),
  ],
};
export function mergeCatalog(
  current: CatalogEntry[],
  incoming: CatalogEntry[],
): CatalogEntry[] {
  const map = new Map(current.map((e) => [e.id, e]));
  for (const e of incoming) map.set(e.id, e);
  return [...map.values()];
}
