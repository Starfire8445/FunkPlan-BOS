import metadata from "../assets/symbols.json";
import type { OrganizationNode, SymbolDefinition } from "./model";
import { presetDefinitions } from "./symbol-builder";
const files = (
  import.meta.env.VITE_INCLUDE_BBK_SYMBOLS === "0"
    ? {}
    : import.meta.glob("../assets/bbk/*.svg", {
        query: "?raw",
        import: "default",
        eager: true,
      })
) as Record<string, string>;
export const builtInSymbols: SymbolDefinition[] = metadata
  .filter((s) => !!files[`../assets/bbk/${s.file}`])
  .map((s) => ({
    ...s,
    keywords: [
      ...s.keywords,
      ...Object.entries({
        ELW: "Einsatzleitwagen",
        WLF: "Wechselladerfahrzeug",
        LF: "Löschgruppenfahrzeug",
        HLF: "Hilfeleistungs-Löschgruppenfahrzeug",
        TLF: "Tanklöschfahrzeug",
        DLK: "Automatikdrehleiter",
        DLAK: "Automatikdrehleiter",
        KdoW: "Kommandowagen",
        MTF: "Mannschaftstransport",
        MTW: "Mannschaftstransport",
        RW: "Rüstwagen",
        GW: "Gerätewagen",
        RTW: "Rettungswagen",
        KTW: "Krankentransport",
        NEF: "Notarzteinsatzfahrzeug",
        AB: "Abrollbehälter",
      })
        .filter(([, label]) =>
          s.label.toLowerCase().includes(label.toLowerCase()),
        )
        .map(([abbr]) => abbr),
    ],
    svg: files[`../assets/bbk/${s.file}`],
  }));
export const presetSymbols = presetDefinitions(builtInSymbols);
export const symbolByReference = (reference: string) =>
  builtInSymbols.find((s) => s.reference === reference)?.id || "";
export function defaultSymbol(kind: OrganizationNode["kind"]): string {
  const refs: Partial<Record<OrganizationNode["kind"], string>> = {
    Leitstelle: "D.2.5",
    Einsatzleitung: "D.3.2",
    "Technische Einsatzleitung": "D.1.1",
    Katastrophenschutzleitung: "D.1.2",
    Führungsgruppe: "D.1.7",
    Führungsstab: "D.1.1",
    Einsatzabschnitt: "D.3.5",
    Einsatzabschnittsleitung: "D.3.5",
    Untereinsatzabschnitt: "D.3.6",
    Bereitstellungsraum: "D.2.1",
    Untereinsatzabschnittsleitung: "D.3.6",
  };
  const presets: Partial<Record<OrganizationNode["kind"], string>> = {
    Stabsstelle: "staff",
    Kräftesammelstelle: "assembly",
    Fahrzeug: "vehicle",
    Staffel: "staffel",
    Gruppe: "group",
    Zug: "platoon",
    Trupp: "troop",
    Fachberater: "advisor",
    Sonstiges: "formation",
    "Externe Stelle": "staff",
  };
  return presets[kind] && presetSymbols.length
    ? "preset-" + presets[kind]
    : symbolByReference(refs[kind] || "1.1");
}
export const allSymbols = (own: SymbolDefinition[]) => [
  ...presetSymbols,
  ...builtInSymbols,
  ...own.filter((o) => !builtInSymbols.some((b) => b.id === o.id)),
];
