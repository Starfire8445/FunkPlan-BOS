import type { CatalogEntry, TalkgroupCatalog } from "./model";
import { analogCatalog } from "./analog-catalog";
import regions from "../assets/regions-nrw.json";
import police from "../assets/police-calls-nrw.json";
import baseline from "../assets/regional-baseline.json";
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
    region: mode === "TMO" ? "NRW" : "",
    organization:
      category === "Feuerwehr"
        ? "Feuerwehr"
        : category === "Rettungsdienst"
          ? "Rettungsdienst"
          : category === "Katastrophenschutz"
            ? "Katastrophenschutz"
            : "BOS",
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
  title: "Rufgruppenkatalog NRW",
  updated: "2026-10-05",
  entries: [
    ...analogCatalog,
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
        organizations:
          suffix === "Anruf" || suffix === "BOS"
            ? ["BOS"]
            : suffix === "Fw"
              ? ["Feuerwehr", "Rettungsdienst", "Katastrophenschutz", "THW"]
              : [
                  "Feuerwehr",
                  "Rettungsdienst",
                  "Katastrophenschutz",
                  "Hilfsorganisationen",
                ],
        displayName: `${region.name} · ${title}`,
        aliases: [region.name, title, region.code],
      }));
      // Grundkontingente nach Abschnitt 3.4.3.3; örtliche Werkfeuerwehr-Zuschläge sind nicht beziffert.
      const count =
        region.type === "city"
          ? 11 +
            Math.floor(
              (baseline.population as Record<string, number>)[region.code] /
                200000,
            )
          : ((baseline.municipalities as Record<string, number>)[region.code] ||
              0) + 3;
      const last = region.code === "DU" ? 26 : 9 + count;
      entries.push(
        ...range(10, last, (n) => ({
          ...entry(
            `${region.code}_${n}`,
            "TMO",
            region.prefix + n,
            "Regional · Pool",
            "Grundkontingent nach IdF-Konzept; örtliche Zuschläge können ergänzt werden.",
          ),
          region: region.name,
          organization: "BOS",
          organizations: [
            "Feuerwehr",
            "Rettungsdienst",
            "Katastrophenschutz",
            "Hilfsorganisationen",
            "THW",
          ],
          displayName: `${region.name} · ${n}`,
          aliases: [region.name, `${region.name} ${n}`],
        })),
      );
      return entries;
    }),
    ...police.map((pol) => {
      const assigned = pol.regions.map(
        (code) => regions.find((r) => r.code === code)!.name,
      );
      return {
        ...entry(
          `${pol.code}_Anruf_Pol`,
          "TMO",
          pol.dial,
          "Polizei · Anruf",
          `Rufname: ${pol.callsign}. Abweichende Teilzuständigkeiten siehe Konzept Tabelle 6.`,
        ),
        region: assigned[0] || "NRW",
        regions: assigned,
        organization: "Polizei",
        displayName: `${assigned.join(" / ") || "Landesleitstelle"} · Polizei`,
        aliases: [...assigned, pol.callsign, "Polizei"],
      };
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
    ...[
      [8001, 8184],
      [8555, 8799],
      [8851, 9000],
    ].flatMap(([a, b]) =>
      range(a, b, (n) =>
        entry(`TBZ_${n}_UNI`, "TMO", String(n), "Überregional · planbar"),
      ),
    ),
    ...[
      [8256, 8264],
      [8449, 8459],
    ].flatMap(([a, b]) =>
      range(a, b, (n) =>
        entry(`TBZ_${n}_NW`, "TMO", String(n), "Überregional · planbar"),
      ),
    ),
    ...[1, 2].map((n) => ({
      ...entry(`T_LVNW-${n}`, "TMO", String(7099 + n), "THW · Landesverband"),
      organization: "THW",
    })),
    ...range(1, 20, (n) => ({
      ...entry(
        `Bw_Pool_${String(n).padStart(2, "0")}`,
        "TMO",
        String(9020 + n),
        "Bundeswehr",
      ),
      organization: "Bundeswehr",
    })),
    ...range(1, 8, (n) =>
      entry(
        `BBK_ATF_${String(n).padStart(2, "0")}`,
        "TMO",
        String(9010 + n),
        "Analytische Task Force",
      ),
    ),
    entry("BBK ATF Fü", "TMO", "9010", "Analytische Task Force"),
    ...[
      ["NRW_Rhein", "7017"],
      ["BU_NRW-BOS1", "7151"],
      ["BU_NRW-BOS2", "7152"],
      ["NRW_KBD", "7015"],
      ["Notkom_AS_NW", "7000"],
      ["NRW_IM_01", "7001"],
      ["NRW_IM_02", "7002"],
      ["NRW_IM_03", "7003"],
      ["NRW_BZ_AR", "7010"],
      ["NRW_BZ_D", "7011"],
      ["NRW_BZ_DT", "7012"],
      ["NRW_BZ_K", "7013"],
      ["NRW_BZ_MS", "7014"],
      ["OrtsBer_AN", "7008"],
      ["OrtsBer_AUS", "7009"],
      ["BMI_KatS-1", "9001"],
    ].map(([name, dial]) =>
      entry(name, "TMO", dial, "Überregional · Sonderaufgaben"),
    ),
    ...["ASB", "DLRG", "DRK", "JUH", "MHD"].flatMap((name, i) => [
      {
        ...entry(
          `NRW_${name}`,
          "TMO",
          String(7020 + i * 10),
          "Hilfsorganisationen",
        ),
        organization: "Hilfsorganisationen",
        aliases: [name],
      },
      ...range(1, 3, (n) => ({
        ...entry(
          `${name}_S_${String(n).padStart(2, "0")}`,
          "TMO",
          String(7020 + i * 10 + n),
          "Hilfsorganisationen · Schulen",
        ),
        organization: "Hilfsorganisationen",
        aliases: [name],
      })),
    ]),
    ...range(1, 10, (n) =>
      entry(
        `EURO ${String(n).padStart(2, "0")}`,
        "DMO",
        String(150 + n),
        "Grenzüberschreitend",
        n === 5 || n === 10 ? "Reservierte EURO-Rufgruppe." : "",
      ),
    ),
    ...range(4, 8, (n) =>
      entry(
        `EUCOM ${String(n).padStart(2, "0")}`,
        "TMO",
        String(9500 + n),
        "Grenzüberschreitend",
      ),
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
    ...[382, 383, 385, 386].map((n) =>
      entry(
        `${n}_OV_${n - 380}`,
        "DMO",
        String(n),
        "Objektfunk",
        "DMO-1A; ohne Stern, gemäß Konzept nur außerhalb der Schutzzonen.",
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

export type CatalogFilter = {
  mode?: string;
  region?: string;
  organization?: string;
  category?: string;
  query?: string;
};
export function filterCatalog(
  entries: CatalogEntry[],
  filter: CatalogFilter,
): CatalogEntry[] {
  const words = (filter.query || "")
    .toLocaleLowerCase("de")
    .split(/\s+/)
    .filter(Boolean);
  return entries.filter(
    (t) =>
      (!filter.mode || t.mode === filter.mode) &&
      (!filter.region ||
        t.mode !== "TMO" ||
        t.region === filter.region ||
        t.regions?.includes(filter.region)) &&
      (!filter.organization ||
        (t.organization === "BOS" && !t.organizations) ||
        t.organization === filter.organization ||
        t.organizations?.includes(filter.organization) ||
        t.organizations?.includes("BOS")) &&
      (!filter.category || t.category === filter.category) &&
      words.every((word) =>
        `${t.name} ${t.quickDial} ${t.region} ${t.organization} ${t.category} ${t.displayName || ""} ${(t.aliases || []).join(" ")}`
          .toLocaleLowerCase("de")
          .includes(word),
      ),
  );
}

export const talkgroupKey = (t: Pick<CatalogEntry, "name" | "mode">) =>
  `${t.mode}|${t.name.normalize("NFC").trim().toLocaleUpperCase("de")}`;
export function distinctCatalog(entries: CatalogEntry[]): CatalogEntry[] {
  const map = new Map<string, CatalogEntry>();
  for (const t of entries) {
    const key = talkgroupKey(t),
      before = map.get(key);
    if (!before || (before.own && !t.own)) map.set(key, t);
  }
  return [...map.values()];
}
export const matchingCatalogIds = (entries: CatalogEntry[], t: CatalogEntry) =>
  entries.filter((a) => talkgroupKey(a) === talkgroupKey(t)).map((a) => a.id);
