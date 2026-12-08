import metadata from "../assets/symbols.json";
import type { SymbolDefinition } from "./model";
const fold = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("de")
    .replace(/[^\p{L}\p{N}]+/gu, "");
const rules: [string, string[]][] = [
  ["Feuerwehr", ["Fw", "FW"]],
  ["Technisches Hilfswerk", ["THW"]],
  ["Bundeswehr", ["Bw"]],
  ["Polizei", ["Pol"]],
  ["Bundespolizei", ["BPOL"]],
  ["Arbeiter-Samariter-Bund", ["ASB"]],
  ["Deutsche Lebens-Rettungs-Gesellschaft", ["DLRG"]],
  ["Deutsches Rotes Kreuz", ["DRK"]],
  ["Johanniter-Unfall-Hilfe", ["JUH"]],
  ["Malteser Hilfsdienst", ["MHD"]],
  ["Hilfsorganisation", ["HiOrg"]],
  ["Rettungsdienst", ["RD", "RettD"]],
  ["Führungsstab", ["FüStab"]],
  ["Gefahrenabwehrleitung", ["GAL"]],
  ["Leiter Gefahrenabwehr", ["LtrGA"]],
  ["Rotkreuzbeauftragter", ["RKB"]],
  ["Brandschutz", ["Bs"]],
  ["Bergung", ["B"]],
  ["Betreuung", ["Bt"]],
  ["Erkundung", ["Erk"]],
  ["Instandhaltung", ["Inst"]],
  ["Instandsetzung", ["Inst"]],
  ["Logistik", ["Log"]],
  ["Sanität", ["San"]],
  ["Versorgung", ["Vers"]],
  ["Verpflegung", ["Verpfl"]],
  ["Veterinär", ["Vet"]],
  ["Krankenhaus", ["KH"]],
  ["Trupp", ["Tr"]],
  ["Staffel", ["St"]],
  ["Gruppe", ["Gr"]],
  ["Löschzug", ["LZ"]],
  ["Bereitschaft", ["Ber"]],
  ["Abteilung", ["Abt"]],
  ["Gemeinde", ["Gde"]],
  ["Bezirk", ["Bez"]],
  ["Europäische Union", ["EU"]],
  ["Fahrzeug", ["Fz"]],
  ["Kraftfahrzeug", ["Kfz"]],
  ["Anhänger", ["Anh"]],
  ["Kraftrad", ["Krad"]],
  ["CBRN", ["ABC", "CBRN"]],
  ["ABC", ["ABC", "CBRN"]],
  ["Information und Kommunikation", ["IuK", "IUK"]],
  ["Fernmeldewesen", ["Fm"]],
  ["Technische Hilfeleistung", ["TH", "THL"]],
  ["PSNV", ["Psychosoziale Notfallversorgung"]],
  ["Kommandowagen", ["KdoW"]],
  ["Einsatzleitwagen", ["ELW"]],
  ["Tragkraftspritzenfahrzeug mit Wasser", ["TSF-W", "TSFW"]],
  ["Tragkraftspritzenfahrzeug", ["TSF"]],
  ["Kleinlöschfahrzeug", ["KLF"]],
  ["Mittleres Löschfahrzeug", ["MLF"]],
  ["Löschfahrzeug", ["LF"]],
  ["Löschgruppenfahrzeug", ["LF"]],
  ["Hilfeleistungs-Löschgruppenfahrzeug", ["HLF"]],
  ["Hilfeleistungslöschfahrzeug", ["HLF"]],
  ["Tanklöschfahrzeug", ["TLF"]],
  ["Automatikdrehleiter", ["DLK", "DLAK", "DLA(K)"]],
  ["Drehleiter", ["DL", "DLK"]],
  ["Hubarbeitsbühne", ["HAB"]],
  ["Teleskopgelenkmast", ["TGM"]],
  ["Rüstwagen", ["RW"]],
  ["Wechsellader", ["WLF"]],
  ["Gerätewagen", ["GW"]],
  ["Gerätewagen Gefahrgut", ["GW-G", "GWG"]],
  ["Gerätewagen Logistik", ["GW-L", "GWL"]],
  ["Gerätewagen Atemschutz", ["GW-A", "GWA"]],
  ["Mannschaftstransportfahrzeug", ["MTF", "MTW"]],
  ["Mannschaftstransportwagen", ["MTW", "MTF"]],
  ["CBRN-Erkundungswagen", ["CBRN-ErkW", "ABC-ErkKW", "ErkW"]],
  ["Gerätewagen Dekontamination Personal", ["GW-Dekon-P", "Dekon-P"]],
  ["Schlauchwagen", ["SW"]],
  ["Feuerwehrkran", ["FwK", "FK"]],
  ["Tragkraftspritzenanhänger", ["TSA"]],
  ["Netzersatzanlage", ["NEA"]],
  ["Leitstelle", ["LtS", "ILS"]],
  ["Technische Einsatzleitung", ["TEL"]],
  ["Katastrophenschutzleitung", ["KatSL"]],
  ["Einsatzleitung", ["EL"]],
  ["Einsatzleiter", ["EL"]],
  ["Einsatzabschnitt", ["EA"]],
  ["Einsatzabschnittsleitung", ["EAL"]],
  ["Einsatzabschnittsleiter", ["EAL"]],
  ["Untereinsatzabschnitt", ["UEA"]],
  ["Untereinsatzabschnittsleitung", ["UEAL"]],
  ["Untereinsatzabschnittsleiter", ["UEAL"]],
  ["Unterabschnitt", ["UA"]],
  ["Unterabschnittsleitung", ["UAL"]],
  ["Bereitstellungsraum", ["BSR", "BR"]],
  ["Kräftesammelstelle", ["KS"]],
  ["Leitender Notarzt", ["LNA"]],
  ["Organisatorischer Leiter", ["OrgL"]],
  ["Zugführer", ["ZF"]],
  ["Gruppenführer", ["GF"]],
  ["Truppführer", ["TF"]],
  ["Verbandsführer", ["VF"]],
  ["Kreisbrandmeister", ["KBM"]],
  ["Fachberater", ["FB"]],
  ["Führungsgruppe", ["FüGr"]],
  ["Analytische Task Force", ["ATF"]],
  ["Dekontamination", ["Dekon"]],
  ["Dekontamination von Personal", ["Dekon-P"]],
  ["Dekontaminationsgruppe Gerät", ["Dekon-G"]],
  ["Dekontaminationseinheit für Verletzte", ["Dekon-V"]],
  ["Bergungsgruppe", ["BGr", "B"]],
  ["Abstützsystem Holz", ["ASH"]],
  ["Einsatznachsorgeteam", ["ENT"]],
  ["Fachgruppe", ["FGr"]],
  ["Fachzug", ["FZ"]],
  ["Zugtrupp", ["ZTr"]],
  ["Technischer Zug", ["TZ"]],
  ["Fachgruppe Bergungstauchen", ["FGr BT"]],
  ["Fachgruppe Brückenbau", ["FGr BrB"]],
  ["Fachgruppe Elektroversorgung", ["FGr E"]],
  ["Fachgruppe Infrastruktur", ["FGr I"]],
  ["Fachgruppe Notversorgung und Notinstandsetzung", ["FGr N"]],
  ["Fachgruppe Ölschaden", ["FGr ÖL"]],
  ["Fachgruppe Ortung", ["FGr O"]],
  ["Fachgruppe Räumen", ["FGr R"]],
  ["Fachgruppe Schwere Bergung", ["FGr SB"]],
  ["Fachgruppe Sprengen", ["FGr Sp"]],
  ["Fachgruppe Trinkwasserversorgung", ["FGr TW"]],
  ["Fachgruppe Wassergefahren", ["FGr W"]],
  ["Fachgruppe Wasserschaden Pumpen", ["FGr WP"]],
  ["Fachzug Führung-Kommunikation", ["FZ FK", "FüKom"]],
  ["Fachgruppe Führungsunterstützung", ["FGr F"]],
  ["Fachgruppe Kommunikation", ["FGr K"]],
  ["Fachzug Logistik", ["FZ Log"]],
  ["Fachgruppe Logistik-Verpflegung", ["FGr Log-V"]],
  ["Fachgruppe Logistik Materialwirtschaft", ["FGr Log-MW"]],
  ["Trupp Logistik-Materialerhaltung", ["Tr Log-M"]],
  ["Trupp Logistik-Verbrauchsgüterversorgung", ["Tr Log-VG"]],
  ["Trupp Schwerer Transport", ["Tr TS"]],
  ["Ortsverband", ["OV"]],
  ["Trupp Einsatzstellensicherung", ["Tr ESS", "ESS"]],
  ["Trupp Mobiler Hochwasserpegel", ["Tr MHP", "MHP"]],
  ["Trupp Unbemannte Luftfahrtsysteme", ["Tr UL", "UL"]],
  ["Virtual Operations Support Team", ["VOST"]],
  ["Personenkraftwagen", ["PKW", "Pkw"]],
  ["Gerätekraftwagen", ["GKW"]],
  ["All Terrain Vehicle", ["ATV"]],
  ["Bergungsräumgerät", ["BRmG"]],
  ["Mehrzweckgerätewagen", ["MzGW"]],
  ["Mannschaftslastwagen", ["MLW"]],
  ["Lastkraftwagen", ["LKW", "Lkw"]],
  ["Führungskraftwagen", ["FüKW"]],
  ["Führungs- Kommunikationskraftwagen", ["FüKomKW"]],
  ["Mastkraftwagen", ["MastKW"]],
  ["Trinkwasseraufbereitungsanlage", ["TWAA"]],
  ["Medizinische Task Force", ["MTF"]],
  ["Mobiles Betreuungsmodul", ["MBM"]],
  ["Einsatzeinheit", ["EE"]],
  ["Sanitätszug", ["SanZ"]],
  ["Sanitätsgruppe", ["SanGr"]],
  ["Patiententransportgruppe", ["PTGr"]],
  ["Schnelleinsatzgruppe", ["SEG"]],
  ["Schnell-Einsatzgruppe", ["SEG"]],
  ["Schnelleinsatzgruppe Sanität", ["SEG-San"]],
  ["Schnelleinsatzgruppe Rettungsdienst", ["SEG-RD"]],
  ["Schnelleinsatzgruppe soziale Betreuung", ["SEG-B"]],
  ["Behandlungsplatz", ["BHP"]],
  ["Behandlungsplatz-Bereitschaft", ["BHP-B"]],
  ["Betreuungsplatzbereitschaft", ["BTP-B"]],
  ["Patientenablage", ["PA"]],
  ["Unfallhilfsstelle", ["UHS"]],
  ["Rettungsmittelhalteplatz", ["RMHP"]],
  ["Notfallinformationspunkt", ["NIP"]],
  ["Rettungstransporthubschrauber", ["RTH"]],
  ["Intensivtransporthubschrauber", ["ITH"]],
  ["Gerätewagen Sanitätsdienst", ["GW-San"]],
  ["Gerätewagen Betreuung", ["GW-Bt"]],
  ["Betreuungs-LKW", ["Bt-LKW"]],
  ["Betreuungslastkraftwagen", ["Bt-LKW"]],
  ["Betreuungskombi", ["BtKombi"]],
  ["Geräteanhänger", ["GA"]],
  ["Gerätewagen Wasserrettung", ["GW-WR"]],
  ["Gerätewagen Tauchen", ["GW-T"]],
  ["Gerätewagen Strömungsrettung", ["GW-SR"]],
  ["Wasserrettung", ["WR"]],
  ["Strömungsrettung", ["SR"]],
  ["Strömungsretter", ["SR"]],
  ["Feuerlöschboot", ["FLB"]],
  ["Festrumpfschlauchboot", ["RIB"]],
  ["Mehrzweckboot", ["MZB"]],
  ["Mehrzweckarbeitsboot", ["MzAB"]],
  ["Rettungsboot", ["RTB"]],
  ["Abrollbehälter", ["AB"]],
  ["Wechselbrücke", ["Wbr"]],
  ["Wechselbehälter", ["WB"]],
  ["Feldkochherd", ["FKH"]],
  ["Technik Sicherheit", ["TeSi"]],
  ["Atemschutz", ["AS"]],
  ["Spezielle Rettung aus Höhen und Tiefen", ["SRHT"]],
  ["Löschwasserförderung", ["Wasserförderung"]],
  ["Handheld Radio Terminal", ["HRT"]],
  ["Mobile Radio Terminal", ["MRT"]],
  ["Fixed Radio Terminal", ["FRT"]],
  ["Active Paging Radio Terminal", ["APRT"]],
  ["Mobile Basisstation", ["MBS"]],
  ["Access Point", ["AP", "WLAN"]],
  ["Glasfaser", ["LWL"]],
  ["Netzwerkkabel", ["LAN"]],
  ["Sprechfunk im DMO", ["DMO"]],
  ["Sprechfunk im TMO", ["TMO"]],
  ["Wechselverkehr", ["W"]],
  ["Gegenverkehr", ["G"]],
  ["Fernsprechvermittlung VoIP", ["VoIP"]],
  ["SDS", ["Short Data Service"]],
  ["WAN", ["Wide Area Network"]],
  ["Gefährliche Stoffe", ["Gefahrgut"]],
];
const exact: Record<string, string[]> = {
  KTW: ["Krankentransportwagen"],
  NKTW: ["Notfallkrankentransportwagen", "KTW Typ B"],
  RTW: ["Rettungswagen", "Rettungstransportwagen"],
  NEF: ["Notarzteinsatzfahrzeug"],
  NAW: ["Notarztwagen"],
};
export function symbolAliases(
  s: Pick<SymbolDefinition, "label" | "reference">,
): string[] {
  const name = fold(s.label),
    found = new Set<string>();
  for (const [word, aliases] of rules)
    if (name.includes(fold(word)))
      for (const alias of aliases) found.add(alias);
  if (
    /tankloschfahrzeug|mittleresloschfahrzeug|kleinloschfahrzeug|hilfeleistungs?losch/.test(
      name,
    )
  )
    found.delete("LF");
  for (const [abbr, names] of Object.entries(exact))
    if (s.label.split(" · ")[0] === abbr) {
      found.add(abbr);
      for (const alias of names) found.add(alias);
    }
  if (
    /^C\.2\.(2|3|8|9|10|11|12|13|14|15|16|21|22|27|30)$/.test(s.reference) ||
    /^E\.2\.(13|14)$/.test(s.reference)
  ) {
    const numbers = s.label.match(/\d+(?:-\d+)?/g) || [];
    for (const alias of [...found])
      if (
        [
          "ELW",
          "LF",
          "TLF",
          "DLK",
          "DLAK",
          "DLA(K)",
          "DL",
          "GW-L",
          "GWL",
          "FwK",
          "FK",
          "NEA",
          "MLW",
        ].includes(alias)
      )
        for (const number of numbers) {
          found.add(alias + " " + number);
          found.add(alias + number);
          if (s.label.includes("Katastrophenschutz"))
            found.add(alias + number + "KatS");
        }
  }
  if (s.label.includes("Katastrophenschutz"))
    for (const alias of ["LF", "SW"])
      if (found.has(alias)) found.add(alias + "-KatS");
  return [...found];
}
const abbreviationKeys = new Set(
  [
    ...rules.flatMap(([, a]) => a),
    ...metadata.flatMap(symbolAliases),
    ...Object.keys(exact),
  ]
    .map(fold)
    .filter((s) => s.length >= 2),
);
export function matchesSymbol(s: SymbolDefinition, query: string): boolean {
  const q = fold(query);
  if (!q) return true;
  if (abbreviationKeys.has(q))
    return [...s.keywords, s.label, ...symbolAliases(s)].some(
      (alias) => fold(alias) === q,
    );
  const text = fold(
    `${s.label} ${s.reference} ${s.category} ${s.keywords.join(" ")}`,
  );
  return query
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(fold(word)));
}
