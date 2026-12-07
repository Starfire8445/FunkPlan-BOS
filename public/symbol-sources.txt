# Zeichenquellen und getrennte Nutzungsbedingungen

## BBK/BABZ-Paket

Herausgeber: Bundesamt für Bevölkerungsschutz und Katastrophenhilfe, Provinzialstraße 93, 53127 Bonn.

Titel: **Taktische Zeichen im Bevölkerungsschutz – Empfehlungen zur Einführung einer FwDV 102/DV 102**. Publikationsstand: Mai 2024, erste Auflage, ISBN 978-3-949117-29-9. Die mitgegebenen begleitenden Hinweise tragen den Stand 10.02.2025. Das lokal bereitgestellte Paket enthält jeweils 661 SVG-Dateien in freigestellter Ausführung und mit weißer Grundfläche. FunkPlan BOS verwendet ausschließlich die freigestellte Variante.

- [Offizielle BABZ-Lernplattform](https://www.lernplattform-babz-bund.de/)
- [BBK-Originalpublikation, gespiegelt beim Kreisfeuerwehrverband Aschaffenburg](https://kfv-ab.de/images/KFV/2025/250228_TZ/Taktische_Zeichen_im_Bevoelkerungsschutz.pdf), Impressum auf PDF-Seite 127.

Das Impressum erlaubt die Weiterverbreitung der Publikation und ihrer Teile bei vollständiger Quellenangabe und beschränkt die Abgabe auf kostenlose Weitergabe. Es verweist außerdem auf die kostenlos bereitgestellten SVG-Dateien. Die mitgegebenen Begleithinweise nennen ausdrücklich die Implementierung in Führungsanwendungen als Verwendungszweck. Daraus wird keine MIT-, CC0- oder uneingeschränkte kommerzielle Lizenz für diese Grafiken abgeleitet. Die Auslieferung hier erfolgt als kostenloses, quellengekennzeichnetes Paket. Bei einer kommerziellen Nutzung oder wesentlich anderen Verbreitungsform sind die Bedingungen gesondert zu klären.

Die Metadaten in `src/assets/symbols.json` vermerken Referenz, Bedeutung, Quelle und Nutzungsbedingungen. Originaldateinamen wurden durch stabile Hash-IDs ersetzt; die grafischen Pfade wurden nicht inhaltlich neu erfunden. XML-Deklarationen und Generator-Kommentare wurden für die Inline-Verwendung entfernt.

## Fachlicher Status

Die Anwendung kennzeichnet dieses Paket als **überarbeitete Empfehlung** und nennt den Stand im Druck. Die beigefügte SKK-Broschüre von Januar 2012 ist eine ältere Referenz. Die Wahl des SVG-Pakets für diese Anwendung ist keine Aussage darüber, welche Dienstvorschrift eine einzelne Feuerwehr oder Organisation verbindlich eingeführt hat. Die Bibliothek ist austauschbar; organisationsspezifische SVGs können importiert werden.

## Ohne Originalpaket betreiben

`VITE_INCLUDE_BBK_SYMBOLS=0 npm run build` erzeugt eine Anwendung ohne mitgelieferte BBK-Grafiken. Eigene Symbole, Projektimport und alle übrigen Funktionen bleiben verfügbar. Fehlende Zeichen werden als fehlend angezeigt. Alternativ kann das Paket bei der Entwicklung durch ein geprüftes Symbolpaket ersetzt werden; der fachliche Kern besitzt keine Abhängigkeit von konkreten Zeichen-IDs.

## Weitere Referenzen

- SKK: **Empfehlungen für Taktische Zeichen im Bevölkerungsschutz**, Januar 2012, korrigierte zweite Auflage. Lokal gelesen, nicht im öffentlichen Build enthalten.
- **Fernmeldeskizze Bereitschaft 1.pdf** und **Funkskizze Brand Hochhaus Digitalfunk.pdf**: Darstellungsvorbilder für Verzweigungen und Informationsfelder. Die PDFs werden nicht mitgeliefert und ihre originalen Kontaktdaten nicht übernommen.
- Hessisches Muster-Kommunikationsverzeichnis Stromausfall, bereitgestelltes Bild: Darstellungsvorbild für gemeinsame Kommunikationsfelder und technische Druckgestaltung. Kein Hessisches Landeswappen oder fremdes Logo wird als Anwendungsmarke verwendet.

Eigene importierte Symbole bleiben getrennt gekennzeichnet. Die Anwendung erteilt keine Nutzungsrechte an Benutzerdateien.

## Grundauswahl und Zeichengenerator

Die Grundauswahl ergänzt das Originalpaket um ausdrücklich als Kombinationen behandelte generische Stellen, Fahrzeuge und Einheiten. Grundformen und Organisationsfarben stammen aus dem BBK-System. Stabsstellen sind rund; die Kräftesammelstelle ist gelb, mit Fahrzeuggrundform und KS gekennzeichnet. Generische Einheiten enthalten keine ungefragt spezialisierte Löschfahrzeugfunktion. Eigene Kombinationen werden lokal gespeichert und mit Projektdateien portabel gemacht.
