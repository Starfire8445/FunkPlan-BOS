# Rufgruppenkatalog

Mitgelieferte Quellen:

- IdF NRW: **Nutzungskonzept Rufgruppen nichtpolizeiliche Gefahrenabwehr Nordrhein-Westfalen**, Version 4.1, Stand 05.10.2026 (vom Nutzer lokal bereitgestellt).
- IdF NRW: **Taschenkarte Digitalfunk BOS**, Stand 10/2026 (vom Nutzer lokal bereitgestellt).

Der Katalog enthält die konkret benannten Bereiche der Taschenkarte und weitere eindeutig benannte Gruppen des Nutzungskonzepts: regionale Basis- und Poolgruppen, NRW_RTZ, NRW_ZBV, TBZ_BOS, TBZ_NW und TBZ_UNI, DMO-F/K/R/TBZ, Marsch, EURO, EUCOM, DMO- und TMOa-Objektfunk sowie Polizei-Anrufgruppen, Bundeswehr-Pools, THW-Landesgruppen, ATF-, Aufsichtsbehörden-, Hilfsorganisations- und Sondergruppen. Platzhalter wie `Kfz_XX` werden nicht als echte Rufgruppe ausgegeben. Analoge Kanäle sind zusätzlich aus den unten genannten Quellen enthalten. Telefonnummern, Mobiltelefon, analoge Verbindungen und sonstige Verbindungen können frei oder als eigene Katalogeinträge angelegt werden.

## Analoge Kanäle (ab FEplan 1.5)

- **4m NRW:** „Funkkanäle 4m NRW Stand 03.2013.pdf“, vom Nutzer bereitgestellt. Alle 54 örtlichen Zeilen mit ihren Kanalnummern wurden übernommen (`src/assets/analog-4m-nrw.json`). Gemeinsam genutzte Kanalnummern ergeben einen Eintrag mit mehreren Ortsnamen und Suchkürzeln. Duisburg ist Kanal 467/496, Dortmund 467/491. Der historische Stand 03/2013 bleibt sichtbar; eine aktuelle örtliche Zuweisung wird daraus nicht abgeleitet. Die Vorlage nennt keine Bandlage/Betriebsart. Ab 1.5.1 wird G/U als änderbare Planungsvorbelegung für den üblichen Teilnehmerbetrieb über Relais ergänzt; dies ist keine aus der Ortsliste belegte Einzelfreigabe.
- **2m BOS:** [Bundesnetzagentur, VV BOS-Funk, Stand Januar 2026](https://www.bundesnetzagentur.de/DE/Fachthemen/Telekommunikation/Frequenzen/Firmennetze/BOS-Funk/VV_BOS.pdf?__blob=publicationFile&v=4), Abschnitt 1.6.3, Tabelle 7, Seiten 30–33. Enthalten sind die 117 Kanalnummern 01–92 und 101–125. Das ist das allgemeine Kanalraster, keine NRW-Ortsliste; Lokale Nutzung wird nicht vorgegeben. Frequenzen werden nicht übernommen. Für die historisch dokumentierten NRW-Kanäle 20, 21, 25, 31, 50, 53, 55 und 56 wird ab 1.5.1 W/U vorbelegt, bei den übrigen bleibt die Kombination offen.

Betriebsart/Bandlage sind Eigenschaften der geplanten Verbindung und nicht unveränderlich aus der Kanalnummer ableitbar. Quellen der Vorbelegungen: [IdF NRW, Einführung in das Taktische Arbeitsblatt, Seite 4](https://www.idf.nrw.de/service/downloads/pdf/taktisches_arbeitsblatt_einf.pdf) zeigt 470 G/U; [TTB Rhein-Sieg-Kreis, Nutzerhandbuch Version 2.8, Seite 15](https://www.kfv-rsk.de/wp-content/uploads/2020/12/Nutzerhandbuch-Dienstanweisung-RSK-Sprechfunk-2.8-1.pdf) nennt G/U als Standardbetrieb, 464 G/U als Betriebskanal und 510 W/U als Marschkanal. Das [Funkkonzept Feuerwehr Meschede, Stand 04/2009, Seite 2](https://www.feuerwehr-meschede.de/webseitendaten/dateien/stadt/funkkonzept_ff_Meschede.pdf) dokumentiert die genannten 2m-W/U-Kanäle in NRW. Örtliche Sonderfälle werden daraus nicht als allgemeine Vorgabe abgeleitet.

Nach dem Zuweisen lässt sich **Betriebsart / Bandlage** direkt an der Rufgruppe ändern: G/U, G/O, W/U, W/O und bedingtes Gegensprechen bG/U oder bG/O. G bezeichnet Gegensprechen, W Wechselsprechen, U Unterband und O Oberband. Die gewählte Kombination steht im Namen und erscheint dadurch auch auf der Skizze, im PDF und in der Projektdatei. Bisher gespeicherte Namen werden nicht automatisch verändert; sie lassen sich mit demselben Auswahlfeld ergänzen.

Beide Bereiche erscheinen unter **Analogfunk** als Kanäle. Der Regionsfilter bleibt hier ausgeblendet; Ortsnamen der historischen 4m-Liste sind über die Suche auffindbar. Ein Kanal kann wie eine Rufgruppe einer Verbindung zugewiesen werden.

## Regionale TMO-Gruppen

Die Tabellen 1–3 liefern Vorwahlen und Systematik der fünf Basisgruppen aller 54 Gebiete. Beispielsweise sind `DU_Anruf` (2301), `DU_BOS` (2302), `DU_Fw` (2303), `DU_RD` (2304) und `DU_HiOrg` (2305) enthalten. Stadt- und Kreisnamen sowie ausgeschriebene Funktionen sind suchbar.

Die Grundkontingente der Poolgruppen ab Nummer 10 werden nach Abschnitt 3.4.3.3 abgeleitet: Gemeindenanzahl plus drei bei Kreisen; elf plus je vollendete 200.000 Einwohner bei kreisfreien Städten. Die zugrunde liegenden Gemeinde- und Bevölkerungszahlen stammen aus **IT.NRW, Bevölkerung der Gemeinden Nordrhein-Westfalens am 30. Juni 2026, Tabelle 1, Seiten 8–9**, [Originalquelle](https://statistik.nrw/system/files/statistic_reports/a12.pdf). Lizenz: Datenlizenz Deutschland – Namensnennung – Version 2.0. Die daraus abgeleiteten Grundkontingente stehen in `src/assets/regional-baseline.json`; zusätzliche Werkfeuerwehr-Kontingente sind damit nicht bestimmt. Duisburg bleibt nach lokaler Projektvorgabe bis `DU_26` ergänzt. Weitere örtliche Gruppen lassen sich importieren oder anlegen.

Polizeiliche Anrufgruppen sind nach Tabelle 6 den jeweiligen Zuständigkeitsgebieten zugeordnet, auch bei gemeinsamen Leitstellen wie Essen/Mülheim oder Wuppertal/Solingen/Remscheid. Abweichende Teilzuständigkeiten in einzelnen Gemeinden bleiben im Konzept beschrieben.

## Filter und Zuordnung

Der Organisationsfilter berücksichtigt gemeinsame BOS-Gruppen und die im Konzept aufgeführten Nutzerkreise regionaler Gruppen. DMO-Gruppen werden nach ihrem bevorzugten Nutzungsbereich unterschieden; gemeinsame Gruppen wie TBZ oder Marsch bleiben sichtbar. Die Filter sind Suchhilfen, keine Prüfung einer tatsächlichen Funkberechtigung. Außerhalb von TMO gibt es keinen Regionsfilter. Betriebsartwechsel setzen unpassende Kategorie-/Regionsfilter zurück.

Ein Klick auf einen Katalogeintrag weist ihn der ausgewählten Verbindung oder als interne Rufgruppe dem ausgewählten Element zu. Favoriten und eigene Gruppen bleiben bei Projektwechseln erhalten. Beim Wechsel der Bibliothek oder des Projekts werden Suchfilter zurückgesetzt; gespeicherte eigene Gruppen sind sofort auffindbar.

## Anzeige, Farben und eigene Schreibvarianten

Digitalfunkkarten folgen der bereitgestellten IdF-NRW-Vorlage „Ausfüllbare Rufgruppenkarten DIN A4 mit Kurzwahl“. Die Grundfarbe kennzeichnet den Verwendungsbereich. Regionale Leitstellengruppen sind graublau, regionale Poolgruppen grün, Sondergruppen blau, NRW-RTZ/ZBV und TBZ im TMO-Betrieb rosa sowie DMO und TMOa hellgrau. Die Nutzerkreise stehen bei bekannten TMO-Gruppen als beschriftete Farbfelder im unteren Kartenbereich. Die Kurzwahl erscheint, wenn sie im Katalog vorliegt und sich nicht vollständig aus dem Rufgruppennamen ablesen lässt. [IdF NRW · Übersicht der Ausbildungsmaterialien](https://www.idf.nrw.de/kompetenzzentren/digitalfunk/digitalfunk_bos/eingebundene_dokumente/2024-01-31_2_bersicht_ausbildungsmaterial_digitalfunk_lernkompass_jan2024.pdf#page=2)

Katalog, Skizze und PDF zeichnen ab FEplan 1.6.2 dieselbe Karte. Ortsangaben, dokumentierte Geltungsbereiche und einsatzbezogene Hinweise erscheinen auf der Fläche oberhalb der Nutzerkästchen und der Kurzwahl. Bei TBZ-NW und TBZ-UNI zeigt die Karte den lageabhängigen Nutzerkreis als Text. Bei DMO-F/K/R bezeichnen die Nutzerkästchen die bevorrechtigte Nutzung gemäß Abschnitt 2.1 des Nutzungskonzepts. Die Zusatzangaben eigener Katalogeinträge werden bei der Zuweisung ins Projekt übernommen. Sehr lange Kartentexte werden für die Druckdarstellung gekürzt. Im Katalog steht der vollständige Hinweis beim Eintrag.

Die Nutzerkreisfarben folgen der bereitgestellten Taschenkarte. Rot steht für Feuerwehr, Weiß für Rettungsdienst, Ocker für Katastrophenschutz, Blau für THW, Grün für Polizei, Gelb für Rettungshubschrauber und Dunkelgrau für kommunale Ordnungsbehörden.

Die Objektfunkgruppen `382_OV_2`, `383_OV_3`, `385_OV_5` und `386_OV_6` sind nach Fußnote 57 des Konzepts ergänzt: ohne Stern und mit dem dort genannten Einsatzbereich außerhalb der Schutzzonen.

Die Standardansicht fasst Namen je Betriebsart ohne Unterscheidung der Groß-/Kleinschreibung zusammen und bevorzugt den mitgelieferten Namen. Eigene Daten und zugehörige Favoriten-IDs werden dabei erhalten. **Nur eigene Rufgruppen** zeigt weiterhin sämtliche eigenen Einträge zum Bearbeiten oder Entfernen. Bereits zugewiesene Projektrufgruppen werden nicht verändert. Neue eigene Einträge mit bestehendem Namen und gleicher Betriebsart werden beim Speichern erkannt.

## JSON

```json
{
  "format": "FunkPlanBOS-Talkgroups",
  "version": 1,
  "title": "Eigener regionaler Katalog",
  "updated": "2026-12-07",
  "entries": [{
    "id": "eigener-katalog-muster",
    "name": "MUSTER_GRUPPE",
    "mode": "TMO",
    "category": "Muster",
    "region": "Musterkreis",
    "organization": "Feuerwehr",
    "quickDial": "",
    "source": "Eigene fiktive Beispieldaten",
    "note": "Keine reale Rufgruppe",
    "own": true
  }]
}
```

Stabile IDs sind entscheidend: Aktualisierung ersetzt einen Eintrag mit derselben ID und ergänzt andere. Favoriten werden als IDs gespeichert und bei Aktualisierungen nicht gelöscht. Zugewiesene Projektrufgruppen behalten ihren Text unabhängig vom Katalog.

## CSV

Komma, Semikolon und übliche Zeilenenden werden durch Papa Parse erkannt. Kopfzeile:

```csv
id,name,mode,category,region,organization,quickDial,source,note
eigene-muster,MUSTER_GRUPPE,TMO,Muster,Musterkreis,Feuerwehr,,Eigene Daten,Fiktiv
```

`name` ist erforderlich. `mode` ist standardmäßig TMO. Fehlende IDs werden beim Import erzeugt; für spätere Aktualisierungen sollten ausdrücklich stabile IDs mitgeliefert werden. CSV-Einträge werden als eigene Einträge markiert. Fehlende optionale Felder erhalten leere Werte. Export erzeugt das vollständige JSON-Format. Eigene Einträge lassen sich zusätzlich innerhalb der Anwendung bearbeiten.
