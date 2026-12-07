# FunkPlan-BOS-Projektformat 1

Dateiendung: `.funkplan.json`. UTF-8-JSON, keine externen Projektressourcen erforderlich.

| Schlüssel | Bedeutung |
|---|---|
| `format` | Immer `FunkPlanBOS` |
| `version` | Aktuell `1` |
| `id` | Projektkennung |
| `layoutRevision` | Angewendeter Darstellungsstand, ab Anwendung 1.2 aktuell `2`; fehlt er, werden automatische Positionen einmalig erneuert |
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

Vorgaben verwenden ein separates Format: `{ "format": "FunkPlanBOS-Settings", "version": 1, "settings": { ... } }`. Es enthält Dienststelle, Bearbeitung, Logo, Druck-/Anzeigevorgaben sowie Vorgaben für Unterlagenart, Version, Stand und Plannummer. Beim Laden werden Format und Logo geprüft; die Anwendung auf das aktuelle Projekt erfolgt ausdrücklich über die zugehörige Schaltfläche.

## Erweiterungen in Anwendungsversion 1.2

`layoutRevision` kennzeichnet die bereits angewendete Layoutberechnung. Ältere Projekte, Sitzungen und Vorlagen erhalten die einheitlichen Elementmaße und neue Baumgeometrie einmalig beim Laden. Positionen mit `manual: true` oder `fixed: true` werden erhalten. Inhalte, Unterstellungen und Kommunikationszuordnungen bleiben erhalten. Bei Dateien mit aktuellem Darstellungsstand bleiben auch automatische Positionen beim normalen Import unverändert. Das portable Dateiformat bleibt Version 1.

## Erweiterungen in Anwendungsversion 1.3

`areas` enthält Gruppenrahmen, standardmäßig ein leeres Array. Ein optionaler `waypoint: {x,y}` in einer Kommunikationsgruppe bestimmt den manuell gewählten gemeinsamen Verbindungsweg; die Anschlüsse werden aus den aktuellen Elementpositionen abgeleitet. Zurücksetzen entfernt den Wegpunkt. Beide Angaben gehören zum Projekt, Undo/Redo, Vorlagen und Exporten.

Darstellungsstand `layoutRevision: 3` führt die bisher getrennten Angaben `shortName` und `callsign` in `shortName` zusammen. Unterschiedliche vorhandene Werte werden mit „ · “ verbunden, gleiche Werte nicht dupliziert. `callsign` bleibt als leeres Kompatibilitätsfeld erhalten. Die gemeinsame Kennung erscheint unter dem Symbol. Bestehende Organisationen bleiben erhalten, neue Elemente beginnen mit leerer Organisation. Automatische Positionen werden einmalig erneuert; manuelle/fixierte Positionen bleiben erhalten.

Katalogeinträge unterstützen zusätzlich optionale Arrays `organizations` und `regions` zur Zuordnung gemeinsam genutzter Rufgruppen und Leitstellen. Bestehende Einträge mit einzelnen Organisations-/Regionswerten bleiben lesbar.

## Darstellungsstand 4 (Anwendungsversion 1.4)

Das Dateiformat bleibt Version 1. Rufgruppen werden je Kommunikationsgruppe als nebeneinander liegende Sechsecke an einem gemeinsamen Verzweigungspunkt gerendert. Das verschiebbare Feld bleibt ein gemeinsamer Wegpunkt. Interne Rufgruppen nutzen die vorhandene Informationstabelle. Automatische Positionen werden auf die neuen Feldbreiten und Abstände abgestimmt; manuelle/fixierte Positionen bleiben erhalten. Änderungen an Rufgruppenbezeichnungen, eigenen Einträgen oder Favoriten sind für die Darstellung nicht erforderlich.
