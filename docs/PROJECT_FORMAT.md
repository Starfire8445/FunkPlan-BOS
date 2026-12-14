# FEplan-Projektformat 1

Dateiendung: `.feplan.json`; bisherige `.funkplan.json`-Dateien bleiben lesbar. UTF-8-JSON, keine externen Projektressourcen erforderlich.

| Schlüssel | Bedeutung |
|---|---|
| `format` | Immer `FunkPlanBOS` |
| `version` | Aktuell `1` |
| `id` | Projektkennung |
| `layoutRevision` | Angewendeter Darstellungsstand, ab Anwendung 1.6.3 aktuell `8`; fehlt er, werden automatische Positionen einmalig erneuert |
| `metadata` | Plantitel, Zweck, Ort, Dienststelle, Bearbeiter, Nummer, Revision, Stand, ISO-Datumsangaben, optionales eingebettetes Logo |
| `nodes` | OrganizationNode-Objekte mit Typ, Bezeichnung, Nummer, Zeichenreferenz, Erreichbarkeiten, Stärke, Informationsfeldern, internen Rufgruppen und Anordnung der Unterelemente |
| `hierarchy` | Eindeutige Parent-/Child-Unterstellungen mit `placement: main/left/right` und Sortierwert |
| `communications` | Mehrpunktbeziehungen mit `sourceId`, mehreren `targetIds`, bis zu drei `talkgroups`, Bezeichnung und Kennzeichnung zusätzlicher Kommunikation |
| `positions` | Kartenobjekt pro Element-ID mit x, y, `fixed` sowie optional `manual` |
| `view` | Ansichtsmodus und rein visuelle Anzeigeoptionen |
| `print` | Papier, Ausrichtung, Skalierungsmodus, Skalierungswert und Rahmenoption; alte Legendenflags bleiben nur zur Dateikompatibilität erhalten |
| `areas` | Optionale Gruppenrahmen mit ID, Name, Hex-Farbe und zugehörigen Element-IDs; Position und Größe folgen den Mitgliedern |
| `ownSymbols` | Eigene verwendbare SVGs samt Metadaten und Quellenhinweisen |

Talkgroup: `{ "mode": "TMO", "name": "MUSTER_FÜHRUNG", "catalogId": "optional-stabile-id" }`. Zulässige Modi: TMO, DMO, TMOa, Telefon, Mobiltelefon, Analogfunk, Sonstige. Die freie Bezeichnung bleibt gespeichert, auch wenn der Katalogeintrag später entfällt.

ContactField: `{ "id": "...", "label": "Telefon", "value": "", "visible": true, "contact": true }`. Sichtbarkeit und Kontaktklassifizierung erlauben das Ausblenden, ohne Inhalte zu entfernen. Leere Felder können zum späteren Ausfüllen angezeigt werden.

Der definitive maschinenlesbare Vertrag ist `projectSchema` in `src/domain/model.ts`. Dateien werden über `migrateProject` in `src/lib/files.ts` geladen. Version 1 ist das initiale Format. Es gibt keine erfundene Altversion; künftige Migrationen werden als ausdrückliche Schritte ergänzt. Höhere Versionen werden verständlich abgelehnt und nicht verlustbehaftet umgedeutet.

Importgrenzen: 30 MB Dateigröße, 5.000 Elemente, 10.000 Kommunikationsgruppen, 1 MB pro eigenem SVG. IDs dürfen keine reservierten Objekt-Prototypschlüssel verwenden. Doppelte Element-IDs, mehrere organisatorische Eltern, fehlende Referenzen und Zyklen werden abgelehnt. Leere Bezeichnungen oder fehlende Rufgruppenzuweisungen sind dagegen bearbeitbare Prüfhinweise.

Vorlagen verwenden dieselben vollständigen Projektdaten. Beim Öffnen aus einer Vorlage erhält das neue Projekt eine neue Projekt-ID und eigene Datenkopien. Spätere Änderungen am Projekt ändern die Vorlage nicht.

## Erweiterungen in Anwendungsversion 1.1

Das portable Dateiformat bleibt Version 1. Neue optionale Angaben sind `strengthParts` (Führer, Gruppenführer/Unterführer, Mannschaft) und die Anzeigeoptionen `showCommunicationModes` sowie `compactLayout`. Alte Dateien erhalten passende Standardwerte. Automatisch angeordnete alte Projekte werden kompakt neu angeordnet; manuelle/fixierte Positionen bleiben erhalten. Eindeutige alte Standardzeichen für Stabsstelle, Kräftesammelstelle und generische Fahrzeuge werden berichtigt. Eigene Zeichen und bewusst detaillierte Originalzeichen bleiben erhalten.

Vorgaben verwenden seit FEplan 1.5 ein separates Format: `{ "format": "FEplan-Settings", "version": 1, "settings": { ... } }`. Es enthält Dienststelle, Bearbeitung, Logo, Druck-/Anzeigevorgaben sowie Vorgaben für Unterlagenart, Version, Stand und Plannummer. Beim Laden werden Format und Logo geprüft; sie gelten direkt im aktuellen Projekt und für neue Projekte. Die ältere Kennung `FunkPlanBOS-Settings` bleibt lesbar.

## Erweiterungen in Anwendungsversion 1.2

`layoutRevision` kennzeichnet die bereits angewendete Layoutberechnung. Ältere Projekte, Sitzungen und Vorlagen erhalten die einheitlichen Elementmaße und neue Baumgeometrie einmalig beim Laden. Positionen mit `manual: true` oder `fixed: true` werden erhalten. Inhalte, Unterstellungen und Kommunikationszuordnungen bleiben erhalten. Bei Dateien mit aktuellem Darstellungsstand bleiben auch automatische Positionen beim normalen Import unverändert. Das portable Dateiformat bleibt Version 1.

## Erweiterungen in Anwendungsversion 1.3

`areas` enthält Gruppenrahmen, standardmäßig ein leeres Array. Ein optionaler `waypoint: {x,y}` in einer Kommunikationsgruppe bestimmt den manuell gewählten gemeinsamen Verbindungsweg; die Anschlüsse werden aus den aktuellen Elementpositionen abgeleitet. Zurücksetzen entfernt den Wegpunkt. Beide Angaben gehören zum Projekt, Undo/Redo, Vorlagen und Exporten.

Darstellungsstand `layoutRevision: 3` führt die bisher getrennten Angaben `shortName` und `callsign` in `shortName` zusammen. Unterschiedliche vorhandene Werte werden mit „ · “ verbunden, gleiche Werte nicht dupliziert. `callsign` bleibt als leeres Kompatibilitätsfeld erhalten. Die gemeinsame Kennung erscheint unter dem Symbol. Bestehende Organisationen bleiben erhalten, neue Elemente beginnen mit leerer Organisation. Automatische Positionen werden einmalig erneuert; manuelle/fixierte Positionen bleiben erhalten.

Katalogeinträge unterstützen zusätzlich optionale Arrays `organizations` und `regions` zur Zuordnung gemeinsam genutzter Rufgruppen und Leitstellen. Bestehende Einträge mit einzelnen Organisations-/Regionswerten bleiben lesbar.

## Darstellungsstand 4 (Anwendungsversion 1.4)

Das Dateiformat bleibt Version 1. Rufgruppen werden je Kommunikationsgruppe als nebeneinander liegende Sechsecke an einem gemeinsamen Verzweigungspunkt gerendert. Das verschiebbare Feld bleibt ein gemeinsamer Wegpunkt. Interne Rufgruppen nutzen die vorhandene Informationstabelle. Automatische Positionen werden auf die neuen Feldbreiten und Abstände abgestimmt; manuelle/fixierte Positionen bleiben erhalten. Änderungen an Rufgruppenbezeichnungen, eigenen Einträgen oder Favoriten sind für die Darstellung nicht erforderlich.

## Darstellungsstand 5 (Anwendungsversion 1.5 / FEplan)

Projektformatkennung `FunkPlanBOS`, Katalogkennung und IndexedDB-Name `funkplan-bos` bleiben aus Kompatibilitätsgründen erhalten. Die Umbenennung löscht oder verschiebt keine lokalen Daten. Neue Projektdateien verwenden die Endung `.feplan.json`.

Geschwister werden bei der Anordnung zuerst nach Führungsfahrzeug, dann numerischer Nummer und abschließend bisherigem `order` sortiert. `number` bleibt zur Lesbarkeit alter Dateien ein String; die Oberfläche erlaubt leere oder nichtnegative ganzzahlige Nummern. `commandVehicle` ist ein optionaler boolescher Vorrang: fehlt er, werden bekannte Führungsfahrzeuge aus Zeichen und Bezeichnung erkannt. Ein explizites `false` übersteuert diese Erkennung.

Rufgruppen folgen horizontal oder vertikal der Anordnung der direkten Haupt-Unterelemente. Bei vertikalen Listen sitzt das erste Sechseck am ersten Abzweig, weitere folgen darunter. Ein manuell gesetzter Wegpunkt verschiebt weiterhin das gemeinsame Feld. Automatische Positionen werden einmalig erneuert; manuelle/fixierte Positionen bleiben erhalten.

Projektmetadaten, Druck- und Anzeigevorgaben werden über `projectSettings`/`applySettings` synchronisiert. Laden, Bearbeiten und Undo/Redo spiegeln dieselben Vorgaben; Kataloge, Favoriten und eigene Symbole bleiben unabhängig. Vorgabendateien enthalten keine Organisationselemente oder projektspezifischen Titel/Orte.

## Darstellungsstand 7 (FEplan 1.6.2)

Die Kartengeometrie richtet sich nach Gruppenname, Kurzwahl, Zusatzangaben und Nutzerkästchen. Bei älteren Projekten werden die automatischen Positionen neu berechnet. Manuelle und fixierte Positionen bleiben erhalten. Optionale `cardDetails` speichern Kontext, Hinweis und Organisationszuordnung eines zugewiesenen Katalogeintrags in der Projektdatei.

## Darstellungsstand 8 (FEplan 1.6.3)

Die Kartengeometrie lässt den Platz für die Kurzwahl entfallen. Automatische Positionen werden neu berechnet. Die Projektdatei bleibt kompatibel.
