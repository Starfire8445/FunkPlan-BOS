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
      name: `4m Kanal ${channel} G/U`,
      mode: "Analogfunk" as const,
      category: "Analog · 4m NRW (03/2013)",
      region: "",
      regions: places,
      organization: "Feuerwehr",
      quickDial: "",
      own: false,
      source:
        "Feuerwehr Kanalübersicht – 4 m, Stand 03.2013 (bereitgestellte PDF); G/U-Regelbetrieb: IdF NRW, Einführung Taktisches Arbeitsblatt, S. 4; TTB Rhein-Sieg-Kreis, Nutzerhandbuch 2.8, S. 15",
      note: "Historische örtliche Kanalzuordnung, Stand 03/2013. G/U ist eine Vorbelegung für den üblichen Teilnehmerbetrieb über Relais; die Ortsliste selbst nennt keine Betriebsart/Bandlage. Im Projekt änderbar.",
      displayName: places.join(" / ") + " · Stand 03/2013 · G/U-Vorbelegung",
      aliases: [
        ...places,
        ...codes,
        `4m${channel}`,
        `Kanal ${channel}`,
        `${channel} GU`,
        `${channel} G U`,
      ],
    };
  }),
  ...[
    ...Array.from({ length: 92 }, (_, i) => i + 1),
    ...Array.from({ length: 25 }, (_, i) => 101 + i),
  ].map((channel) => {
    const wu = [20, 21, 25, 31, 50, 53, 55, 56].includes(channel);
    return {
      id: `analog-2m-bos-${channel}`,
      name: `2m Kanal ${String(channel).padStart(2, "0")}${wu ? " W/U" : ""}`,
      mode: "Analogfunk" as const,
      category: "Analog · 2m BOS",
      region: "",
      organization: "BOS",
      quickDial: "",
      own: false,
      source:
        "Bundesnetzagentur, VV BOS-Funk, Stand Januar 2026, Abschnitt 1.6.3, Tabelle 7, S. 30–33" +
        (wu ? "; W/U: Feuerwehr Meschede, Funkkonzept 04/2009, S. 2" : ""),
      note: wu
        ? "Historisch dokumentierte W/U-Nutzung für Feuerwehr/BOS in NRW (04/2009), keine aktuelle örtliche Zuweisung. Bei anderer Verwendung im Projekt änderbar."
        : "Allgemeines 2m-Kanalraster. Keine örtliche Zuweisung. Betriebsart/Bandlage nicht festgelegt; im Projekt auswählen.",
      displayName: wu
        ? "Historisch dokumentierte W/U-Nutzung · NRW 04/2009"
        : "Betriebsart / Bandlage auswählen",
      aliases: [
        `2m${channel}`,
        `2m ${channel}`,
        `Kanal ${channel}`,
        ...(wu ? [`${channel} WU`, `${channel} W U`] : []),
      ],
    };
  }),
];
