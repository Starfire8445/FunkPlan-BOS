import type { CatalogEntry } from "./model";
import channels from "../assets/analog-4m-nrw.json";
import regions from "../assets/regions-nrw.json";
const four = new Map<number, string[]>();
for (const [code, list] of Object.entries(channels))
  for (const channel of list) {
    const names = four.get(channel) || [];
    names.push(code);
    four.set(channel, names);
  }
export const analogCatalog: CatalogEntry[] = [
  ...[...four].map(([channel, codes]) => {
    const places = codes.map(
      (code) => regions.find((r) => r.code === code)!.name,
    );
    return {
      id: `analog-4m-nrw-${channel}`,
      name: `4m Kanal ${channel}`,
      mode: "Analogfunk" as const,
      category: "Analog · 4m NRW (03/2013)",
      region: "",
      regions: places,
      organization: "Feuerwehr",
      quickDial: "",
      own: false,
      source:
        "Feuerwehr Kanalübersicht – 4 m, Stand 03.2013 (bereitgestellte PDF)",
      note: "Historische örtliche Zuordnung, Stand 03/2013. Betriebsart und Bandlage sind in der Vorlage nicht angegeben.",
      displayName: places.join(" / ") + " · Stand 03/2013",
      aliases: [...places, ...codes, `4m${channel}`, `Kanal ${channel}`],
    };
  }),
  ...[
    ...Array.from({ length: 92 }, (_, i) => i + 1),
    ...Array.from({ length: 25 }, (_, i) => 101 + i),
  ].map((channel) => ({
    id: `analog-2m-bos-${channel}`,
    name: `2m Kanal ${String(channel).padStart(2, "0")}`,
    mode: "Analogfunk" as const,
    category: "Analog · 2m BOS",
    region: "",
    organization: "BOS",
    quickDial: "",
    own: false,
    source:
      "Bundesnetzagentur, VV BOS-Funk, Stand Januar 2026, Abschnitt 1.6.3, Tabelle 7, S. 30–33",
    note: "Allgemeines 2m-Kanalraster. Keine örtliche Zuweisung und keine Vorgabe einer Betriebsart/Bandlage.",
    aliases: [`2m${channel}`, `2m ${channel}`, `Kanal ${channel}`],
  })),
];
