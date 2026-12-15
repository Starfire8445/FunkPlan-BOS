# FEplan

[Anwendung öffnen](https://starfire8445.github.io/FunkPlan-BOS/) · [GitHub-Repository](https://github.com/Starfire8445/FunkPlan-BOS)

Eine vollständig clientseitige Anwendung für Fernmeldeskizzen, Einsatzorganigramme und Kommunikationsstrukturen. Ohne Registrierung, Backend, Telemetrie oder externe Laufzeit-APIs. Einsatzdaten werden lokal im Browser und in exportierten Projektdateien verarbeitet.

## Lokal starten

Voraussetzung: Node.js 24 und npm.

```sh
npm ci
npm run dev
```

Die ausgegebene lokale Adresse im Browser öffnen. Die integrierte Musterplanung „Brand in einer Gewerbehalle“ verwendet ausschließlich fiktive Bezeichnungen und Rufgruppen.

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

Für die Browserprüfungen wird lokal Google Chrome verwendet; in CI installiert der Workflow Playwright Chromium.

```sh
npm run test:e2e
```

`npm run review` erzeugt mit lokal installiertem Chrome eine Beispieldatei, ein A1-PDF und Bildschirmvorschauen unter `review/`. Dieses Verzeichnis wird nicht in Git übernommen.

## Neu in Version 1.5.1

Analoge Kanäle enthalten Betriebsart und Bandlage: G/U als änderbare Vorbelegung des üblichen 4m-Relaisbetriebs und W/U bei historisch dokumentierten NRW-2m-Kanälen. Nicht belegte 2m-Kombinationen bleiben offen. Nach dem Zuweisen lässt sich **Betriebsart / Bandlage** direkt an der Rufgruppe auswählen oder ändern; die Kombination erscheint in Skizze, PDF und Projektdatei. Alte Kanalnamen bleiben erhalten und können dort ebenfalls ergänzt werden. Quellen und Abgrenzung stehen in der [Katalogdokumentation](docs/TALKGROUP_CATALOG.md).

## Neu in Version 1.5

Die Anwendung heißt **FEplan**. In der Kopfleiste steht darunter die Einheit/Dienststelle. Die bisherige Webadresse bleibt erreichbar; vorhandene Projekte, eigene Kataloge und Symbole sowie lokale Daten bleiben erhalten.

**Automatisch anordnen** sortiert Geschwister nach ihren numerischen Nummern (1, 2, 10). Führungsfahrzeuge stehen zuerst, bei vertikaler Anordnung oben. ELW/KdoW und THW-Führungsfahrzeuge werden erkannt; bei Fahrzeugen lässt sich die Zuordnung ausdrücklich ändern. Nummern haben ein Zahlenfeld mit Pfeiltasten. Gleichgeordnete neue Elemente heißen neutral „Neues Element“. Im Rechtsklickmenü der Einsatzleitung lassen sich Leitstelle oberhalb und Bereitstellungsraum seitlich ergänzen. Vertikale Unterelemente erhalten auch vertikal angeordnete Rufgruppen; das erste Sechseck bleibt am ersten Abzweig.

Projektinformationen und Einstellungen verwenden dieselben Werte. Änderungen gelten direkt und werden für neue Projekte übernommen. Unter **Vorgaben** reichen **Vorgaben als Datei speichern** und **Vorgaben laden** für Kopfzeile, Logo und Druck-/Anzeigeeinstellungen; die drei Übernahme-Schaltflächen entfallen. Alte Vorgabendateien werden weiterhin gelesen.

Alle 661 Originalzeichen sind auf Suchkürzel geprüft; 352 besitzen zusätzliche Suchbegriffe. Beispielsweise sind RW, WLF, LF20, ELW1, TSF-W, GW-L2, BtKombi und THW-Fachgruppen auffindbar. Die Suche nach RW trifft nicht mehr allein wegen des Wortteils „Feuerwehr“. Ein beschriftetes HLF-Grundzeichen ergänzt die unveränderten Originale. Die vollständige [Prüfliste als CSV](docs/SYMBOL_SEARCH_AUDIT.csv) lässt sich mit `npm run symbols:audit` neu erzeugen.

Der Katalog enthält die örtlichen 4m-Kanalzuordnungen der bereitgestellten NRW-Liste **Stand 03/2013** sowie die 117 allgemeinen 2m-Kanäle der Bundesnetzagentur. Unter **Analogfunk** lässt sich z. B. „Duisburg“ oder „2m 50“ suchen. Analoge Kanäle sind keine digitalen Rufgruppen. Quellen und Abgrenzung: [Katalogdokumentation](docs/TALKGROUP_CATALOG.md).

Für die Weiterbearbeitung in **Visio Desktop** oder **LibreOffice/OpenOffice Draw** steht der vorhandene SVG-Export zur Verfügung. SVG ist ein Vektorformat; in Draw kann man importierte Grafiken ggf. aufbrechen und Formen bearbeiten. Die FEplan-Unterstellungen und Rufgruppenzuordnungen werden dabei nicht als native Office-Objekte übertragen. Ein direkter VSDX-/ODG-Export ist nicht enthalten. Die vollständige FEplan-Projektdatei sollte parallel gespeichert bleiben. [SVG-Import in Visio](https://support.microsoft.com/en-gb/visio/import-or-insert-graphics-into-visio-drawings), [LibreOffice Draw: SVG und Bildbearbeitung](https://books.libreoffice.org/en/DG262/DG26206-EditingImages.html).

## Neu in Version 1.4

Gemeinsame Rufgruppen stehen am Verzweigungspunkt, bei vertikalen Listen am ersten Abzweig. Bis zu drei Sechsecke stehen nebeneinander auf derselben Leitung. Dezente Farbstreifen folgen den Nutzerkreisen der IdF-Taschenkarte. Interne Rufgruppen stehen im Informationsfeld neben dem Zeichen; eine leere Organisation bleibt ausgeblendet.

Der Druckkopf richtet Metadaten rechtsbündig aus und zentriert den linken Textblock vertikal am Logo. Gruppenrahmen liegen einige Pixel tiefer; die vier Anordnungsaktionen im Rechtsklickmenü besitzen Richtungssymbole. Eigene SVGs werden ausschließlich im Bereich **Eigene Symbole** importiert.

Zusätzliche Objektfunkgruppen ohne Stern (382, 383, 385, 386) aus der Fußnote des Nutzungskonzepts sind enthalten. Im Standardkatalog werden gleiche Rufgruppennamen je Betriebsart unabhängig von Groß-/Kleinschreibung zusammengefasst. Eigene Einträge bleiben unter **Nur eigene Rufgruppen** bearbeitbar; Favoriten und bestehende Zuweisungen bleiben erhalten. Neu angelegte Dubletten werden erkannt.

## Neu in Version 1.3

Korrigierte Regions-/Organisationsfilter und erweiterte regionale Poolgrundkontingente aus dem IdF-Konzept. Allgemeine Betriebsarten zeigen keinen Regionsfilter. Die übrigen eindeutig benannten Bereiche der Taschenkarte und des Nutzungskonzepts sind ergänzt; örtliche Werkfeuerwehr-Zuschläge können weiterhin importiert werden. Details und Datenquellen stehen in [Rufgruppenkatalog](docs/TALKGROUP_CATALOG.md).

Elemente werden in der Reihenfolge Nummer, Bezeichnung, taktisches Zeichen und weitere Angaben bearbeitet. Organisation beginnt leer und erscheint ausgefüllt im Informationsfeld. **Kurzbezeichnung / OPTA** ersetzt die getrennten Eingaben und erscheint unter dem Symbol; ältere Werte werden zusammengeführt. Leere angelegte Zusatzfelder lassen sich als Ausfüllzeilen im Ausdruck anzeigen.

Ausgewählte Verbindungen besitzen einen **blauen Ziehgriff** zum Verschieben ihres Verbindungswegs; Pfeiltasten funktionieren ebenfalls. **Verbindungsweg zurücksetzen** stellt die automatische Linienführung her. Mehrere Elemente mit Strg/⌘ markieren und **Auswahl gruppieren** wählen: Ein benannter farblich dezenter Gruppenrahmen folgt den Elementen und erscheint im Export. Namen, Farben und Mitglieder werden unter den Projekteigenschaften bearbeitet.

Der Druckkopf zeigt Planangaben links und Metadaten kompakt rechts. Die zusätzliche Blatt-/Formatbezeichnung und Plannummer entfallen im Ausdruck.

## Neu in Version 1.2

Einheitliche Grundbreite und Mindesthöhe der Elemente, mittige einzeilige Bezeichnungen und Kurzbezeichnungen direkt unter dem Symbol. Informationsfelder liegen mit festem Innenabstand vollständig im Außenrahmen. Lange Bezeichnungen bleiben vollständig erhalten; zunächst wird ihre Schrift bis auf 12 px angepasst, erst bei noch längeren Bezeichnungen wächst die Breite.

Horizontale Ebenen verwenden gemeinsame Verteilerlinien. Vertikal angeordnete Kinder stehen in einer Spalte rechts einer durchgehenden Stammleitung. Verschachtelte seitliche Elemente werden umgangen; freie Verbindungen erhalten kurze orthogonale Wege. Vorhandene automatische Anordnungen werden beim Laden aktualisiert. Für selbst verschobene Elemente kann **Automatisch anordnen** genutzt werden; fixierte Positionen bleiben dabei erhalten.

## Neu in Version 1.1

Regionale TMO-Basisgruppen für alle 54 NRW-Gebiete, städtische Grundkontingente und Duisburg bis `DU_26`; sichtbares Speichern eigener Rufgruppen und zurückgesetzte Filter; kompakte vollständig umrandete Elemente; OPTA, Ansprechpartner, Telefon und berechnete Mannschaftsstärke; Druckkopf mit sämtlichen Planangaben oben; portable Vorgabendateien; neutrale seitliche Elemente und ein eigener taktischer Zeichengenerator.

Beim Typwechsel werden nur automatisch vergebene Bezeichnungen umbenannt. Die Nummer bezeichnet weiterhin z. B. einen Einsatzabschnitt; Kurzbezeichnung ist eine zusätzliche Kennung. Freie Kommunikation wählt Ausgangspunkt und Ziele vor dem Anlegen ausdrücklich aus.

## Bedienung

1. Über **Neu** ein leeres Projekt oder eine Musterplanung anlegen. Unter **Projekt** rechts Titel, Dienststelle und Planungsdaten bearbeiten.
2. Im linken Organisationsbaum ein Element auswählen. Unten einen Elementtyp wählen und ein Unterelement ergänzen. Unterstellung, seitliche Zuordnung und Reihenfolge werden rechts bearbeitet. Rechtsklick auf ein Element öffnet weitere Aktionen.
3. Rechts die Anordnung der Unterelemente horizontal oder vertikal festlegen. Diese Einstellungen sind beliebig kombinierbar. **Automatisch anordnen** berechnet die Skizze neu; fixierte Positionen bleiben erhalten. Manuelle Positionen werden bei normalen Bearbeitungen beibehalten, eine ausdrücklich ausgelöste Gesamtanordnung setzt nicht fixierte manuelle Positionen zurück.
4. Unter **Taktische Zeichen** ein Zeichen suchen und dem ausgewählten Element zuweisen. Eigene SVGs werden bereinigt, lokal gespeichert und in Projektdateien eingebettet. Informationsfelder können rechts frei ergänzt werden; leere Felder können zum Ausfüllen stehen bleiben.
5. Eine Verbindung anklicken, um ihre Rufgruppen und die gemeinsam zugeordneten Ziele zu bearbeiten. Ein gemeinsamer Kommunikationsknoten ist eine echte Mehrpunktbeziehung mit bis zu drei Kommunikationswegen. Doppelklick auf eine unbelegte Führungslinie legt eine Kommunikation an. Die Werkzeugleiste öffnet für freie Verbindungen eine ausdrückliche Auswahl von Ausgangspunkt und Zielen. Zusätzliche Verbindungen ändern keine Unterstellung.
6. Im Katalog suchen, filtern, Favoriten markieren oder eigene Einträge/JSON-/CSV-Kataloge importieren. Ein Klick weist eine Rufgruppe der ausgewählten Verbindung oder als interne Rufgruppe dem ausgewählten Element zu.
7. Mit **Speichern** eine portable `.feplan.json`-Datei herunterladen. **Öffnen** stellt sie vollständig wieder her. Über **Vorlagen** lassen sich unabhängige Projektkopien erzeugen.
8. **Druckvorschau / Export** zeigt das tatsächliche SVG-Drucklayout. A4 bis A0, Hoch-/Querformat und unabhängige Skizzenskalierung werden unterstützt. PDF erhält Vektoren und echten Text. SVG und PNG können wahlweise nur die Skizze enthalten; dabei ist auch transparenter Hintergrund möglich.

Tastatur: Strg/⌘+S speichern, Strg/⌘+Z rückgängig, Strg/⌘+Umschalt+Z wiederholen, Strg/⌘+D duplizieren, Strg/⌘+C/V Teilstrukturen kopieren, F Gesamtansicht, Entf Auswahl löschen. Mehrfachauswahl mit Strg/⌘ oder Umschalt bzw. Auswahlrahmen.

## Lokale Daten und Offlinebetrieb

Nach dem ersten vollständigen Laden einer Produktionsfassung wird die Anwendung durch einen Service Worker offline verfügbar. Dies gilt über HTTPS oder localhost. Der Entwicklungsserver ist nicht der Offline-Abnahmetest; dafür `npm run build` und `npm run preview` verwenden.

IndexedDB speichert die letzte Sitzung, Vorlagen, eigene Symbole, Katalogergänzungen, Favoriten und Vorgaben. Die Anwendung zeigt den Speicherstatus. Browserdaten können gelöscht werden; deshalb ist die automatische Speicherung **keine Datensicherung**. Ein anderer Browser oder ein anderes Gerät besitzt nicht automatisch dieselben Daten. Die Ablage ist nicht automatisch verschlüsselt oder behördlich freigegeben. Einstellungen → Datenschutzerklärung bietet eine Löschfunktion. Impressum und Datenschutzerklärung sind auch direkt über die Fußzeile erreichbar.

Beim Bezug der statischen Anwendung fallen die üblichen Verbindungsdaten beim gewählten Webhost an. Projekte, Rufgruppenzuordnungen und Kontaktdaten werden durch die Anwendung nicht hochgeladen.

## GitHub Pages

1. Dieses Verzeichnis als eigenes GitHub-Repository anlegen und auf `main` pushen.
2. Im Repository unter **Settings → Pages → Build and deployment → Source** **GitHub Actions** wählen.
3. Der enthaltene [Workflow](.github/workflows/pages.yml) prüft, baut und veröffentlicht `dist/` nach jedem Push auf `main`.

Die Vite-Basis ist `./`: Assets, Webmanifest und Service Worker funktionieren sowohl unter `/funkplan-bos/` als auch auf einer eigenen Domain. Es gibt keine History-Routen und daher keinen serverseitigen SPA-Fallback. `BASE_PATH=/anderer/pfad/ npm run build` ist für einen expliziten Basispfad möglich. Keine absoluten `/assets`-Pfade in neue Komponenten einführen.

Das öffentliche Repository ist `Starfire8445/FunkPlan-BOS`. GitHub Pages wird über den enthaltenen Workflow aus `main` veröffentlicht. [Offizielle Anleitung zu Pages-Workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Fachliche Quellen und Zeichenrechte

Die 661 mitgegebenen BBK/BABZ-SVGs liegen getrennt vom Anwendungscode unter `src/assets/bbk/`. Jedes Zeichen besitzt Bezeichnung, Referenz, Kategorie, Suchbegriffe und Quellenmetadaten. Das Paket wird als **überarbeitete Empfehlung** bezeichnet; es wird keine verbindliche Einführung einer Dienstvorschrift behauptet. Organisationsbezogene Vorgaben haben Vorrang. Details: [Zeichenquellen und Nutzungsbedingungen](docs/SYMBOL_SOURCES.md).

Der Rufgruppenkatalog enthält die regionalen Basisgruppen aller 54 Gebiete, die dokumentierten städtischen Grundkontingente, Duisburg bis DU_26 gemäß ergänzender Projektvorgabe sowie den überregionalen Auszug. Vollständige lokale Zusatzkontingente anderer Städte und Kreise liegen nicht vor und werden nicht erfunden. Schaltberechtigungen, Zuweisungen und Verfügbarkeit werden nicht überprüft. Details: [Katalogformat und Quellen](docs/TALKGROUP_CATALOG.md).

Für eine Auslieferung ohne BBK-Grafiken:

```sh
VITE_INCLUDE_BBK_SYMBOLS=0 npm run build
```

Die Anwendung bleibt mit eigener Symbolbibliothek verwendbar; fehlende Zeichen werden erkennbar angezeigt. Quellenmetadaten bleiben im Quellprojekt erhalten.

## Architektur und Dateiformat

- [Architektur](docs/ARCHITECTURE.md)
- [Versioniertes Projektformat](docs/PROJECT_FORMAT.md)
- [Umsetzungsplan](IMPLEMENTATION_PLAN.md)
- [Prüfstand und Einschränkungen](CHANGELOG.md)
- [Drittanbieter-Lizenzen](THIRD_PARTY_NOTICES.md)

Eine MIT-Lizenz ist eine geeignete Option für den selbst erstellten Anwendungscode. Die endgültige Lizenzentscheidung ist noch offen; sie würde die separat behandelten BBK-Zeichen und Drittanbieter nicht umfassen. Siehe [Lizenzoption](docs/CODE_LICENSE_OPTION.md).

## Grenzen der ersten Fassung

Die Ausgabe ist einseitig; große Skizzen werden auf das gewählte Papierformat skaliert und bei zu kleiner Schrift gemeldet. Mehrseitiges Kacheln und ein freier Drucklayout-Editor sind nicht enthalten. Nach starken manuellen Verschiebungen oder frei gezogenen Querbeziehungen können Linien und Beschriftungen kollidieren; die Prüfung weist auf erkannte Kollisionen hin. Es gibt keine Prüfung realer Funkversorgung oder taktischer Zulässigkeit.

Die aktuelle Fachmodellgrenze liegt bei 5.000 Elementen pro Datei als Schutz vor übergroßen Importen. Es gibt keine fachlich festgelegte Begrenzung auf eine bestimmte Anzahl von Hierarchieebenen. Die interaktive Performance hängt von Browser und Skizzengröße ab.
