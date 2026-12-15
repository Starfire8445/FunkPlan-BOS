# FEplan 1.6.12 – Aufgeräumte Ansichtsleiste

Die Ansichtsleiste enthält nur noch die Ansichtsumschaltung und bei eingeklapptem Seitenbereich die Schaltfläche „Eigenschaften“.

---

# FEplan 1.6.11 – Farbige Rufgruppenkarten in der Musterplanung

„Brand in einer Gewerbehalle“ zeigt fiktive Rufgruppen mit farbigen Hintergründen und Nutzergruppenmarkierungen. Die Anzeigeoptionen gelten auch für die Musterkarten.

---

# FEplan 1.6.10 – Farben und Betriebsart der Rufgruppenkarten

„Farbige Rufgruppenkarten“ schaltet die farbige Fläche und die Nutzerkästchen gemeinsam. „Betriebsart bei Rufgruppen anzeigen“ ergänzt die Betriebsart auf den Karten und bei internen Rufgruppen. Die Optionen gelten in der Skizze, im Katalog und im Export.

---

# FEplan 1.6.9 – Bezeichnungen der Mannschaftsstärke

Die Felder heißen „Führer“, „Unterführer“ und „Einsatzkräfte“. Die berechnete Summe ist als „Gesamtstärke“ beschriftet.

---

# FEplan 1.6.8 – Rufgruppenkarten mit weißem Hintergrund

Unter „Anzeigeoptionen“ lassen sich die farbigen Flächen der Rufgruppenkarten abschalten. Die Einstellung gilt für Katalog, Skizze und Export. Die farbigen Nutzergruppenmarkierungen bleiben sichtbar.

---

# FEplan 1.6.7 – Fernmeldeskizzen

Die Ansicht heißt „Fernmeldeskizzen“. Die Standard-Unterlagenart „Fernmeldeskizze“ erscheint auch beim Öffnen älterer Projekte und Vorgaben.

---

# FEplan 1.6.6 – Rufgruppen entlang der Verbindung

Auf senkrechten Leitungsabschnitten stehen Rufgruppen untereinander, auf waagerechten nebeneinander. Das gilt auch für freie und manuell verschobene Verbindungen.

---

# FEplan 1.6.5 – Einheitliche Rufgruppenzeichen

Rufgruppenzeichen haben im Katalog, in der Skizze und im Druck dieselben Proportionen. Sie zeigen den Namen und, sofern vorhanden, die farbigen Markierungen des Nutzerkreises.

---

# FEplan 1.6.4 – Rechtliche Informationen in den Einstellungen

Impressum und Datenschutzerklärung haben eigene Reiter unter dem Zahnrad und sind auch über die Fußzeile erreichbar.

---

# FEplan 1.6.3 – Kompaktere Rufgruppenkarten

Die Kurzwahl entfällt auf Digitalfunkkarten. Unter den Kartendetails stehen die Nutzerkästchen mittig. Kurzwahlen bleiben im Rufgruppenkatalog suchbar.

---

# FEplan 1.6.2 – Einheitliche Digitalfunkkarten

Katalog, Skizze und Druck verwenden dieselbe SVG-Karte. Auf der einfarbigen Fläche stehen Gruppenname und vorliegende Zusatzangaben. Beschriftete Nutzerkästchen und die Kurzwahl bilden den unteren Bereich. Beantragungshinweise und lageabhängige Nutzerkreise folgen dem IdF-Konzept. Eigene Katalogangaben werden beim Zuweisen in der Projektdatei gespeichert.

---

# FEplan 1.6.1 – Impressum und Datenschutzerklärung

Impressum und Datenschutzerklärung sind in der Fußzeile erreichbar. Beide verwenden dieselben Anbieterangaben wie die GitHub-Pages-Websites zu FwConnect und Kikiriki. Das Impressum bündelt die Fachquellen und Lizenzhinweise. Die Datenschutzerklärung beschreibt die lokale Datenverarbeitung und das Hosting über GitHub Pages.

---

# FEplan 1.6.0 – Digitalfunk-Rufgruppenkarten

Die Karten im Katalog, in der Zeichnung und im PDF folgen der Gestaltung der IdF-NRW-Vorlage. Flächenfarben kennzeichnen den Verwendungsbereich. Bei bekannten TMO-Gruppen stehen die Nutzerkreise in einzelnen Farbfeldern. Vorliegende Kurzwahlen erscheinen zusätzlich, wenn sie nicht bereits im Namen stehen. Beim Laden älterer Projekte passt FEplan automatische Positionen an die Kartenbreiten an. Manuelle und fixierte Positionen bleiben erhalten.

---

# FEplan 1.5.1 – Analoge Betriebsarten und Bandlagen

- 4m-Kanäle mit G/U als änderbare Planungsvorbelegung für den üblichen Teilnehmerbetrieb über Relais. Die ursprüngliche Ortsliste bleibt Quelle der historischen Kanalzuordnung; sie belegt selbst keine Betriebsart. Ergänzende Grundlagen: IdF-Arbeitsblatt und TTB Rhein-Sieg-Kreis.
- 2m-Kanäle 20, 21, 25, 31, 50, 53, 55 und 56 mit historisch belegtem W/U nach dem Funkkonzept der Feuerwehr Meschede (04/2009). Andere 2m-Kombinationen bleiben offen.
- Direktes Auswahlfeld für Betriebsart/Bandlage an zugewiesenen analogen Rufgruppen, auch bei bisher gespeicherten bloßen Kanalnummern. G/U, G/O, W/U, W/O und bG/U bzw. bG/O sind auswählbar. Kein automatisches Überschreiben bereits gespeicherter Namen. Die gewählte Kombination gehört zur Bezeichnung und erscheint in Projektdatei und Exporten.

Prüfungen: 100 Fachtests und 18 Browserabläufe; TypeScript und Produktionsbuild. Kombinationen, Wechsel ohne doppelte Kürzel, Vorbelegungen, Projektdatei, Kommunikationsfeld, Wiederherstellung und Druckdarstellung geprüft.

---

# FEplan 1.5 – Nummerierung, Vorgaben und analoge Kanäle

- Umbenennung der Anwendung in FEplan, einschließlich Kopfleiste, PWA, Downloadnamen und Hilfe. Einheit/Dienststelle steht kleiner darunter. Bisherige Webadresse, Projekt-/Katalogkennungen und lokale Datenbank bleiben kompatibel.
- Automatische Anordnung nach numerischer Nummer (1, 2, 10); Führungsfahrzeuge stehen zuerst. Erkennung bekannter ELW/KdoW/THW-Führungsfahrzeuge mit ausdrücklicher Übersteuerung am Fahrzeug. Zahlenfeld für Nummern; neue Einsatzabschnittsnummern schließen an die höchste vorhandene Nummer an.
- Leitstelle oberhalb und Bereitstellungsraum seitlich über das Kontextmenü der Einsatzleitung. Gleichgeordnete Elemente beginnen neutral als „Neues Element“.
- Rufgruppen-Sechsecke folgen vertikalen Unterelementen untereinander, mit dem ersten Feld am ersten Abzweig. Gemeinsame Verbindung, Farben, manuelle Wegpunkte und Exporte bleiben erhalten.
- Gemeinsame Projekt-/Vorgabenwerte einschließlich Logo, Druck- und Anzeigeeinstellungen. Bearbeiten, Laden und Undo/Redo aktualisieren beide Ansichten. Die drei Übernahme-Schaltflächen entfallen; Vorgaben werden als Datei gespeichert oder direkt geladen. Alte Vorgabendateien bleiben lesbar.
- Alle 661 Originalzeichen für Suchkürzel geprüft; 352 mit ergänzten Suchbegriffen, dokumentiert in einer reproduzierbaren CSV-Prüfliste. Gezielt auffindbare Fahrzeugkürzel, etwa RW, WLF, LF20, ELW1, GW-L2, TSF-W, BtKombi und weitere Organisations-/Funktionskürzel. RW trifft nicht allein wegen „Feuerwehr“. Ein beschriftetes HLF-Grundzeichen ergänzt die unveränderten Originale.
- Analoge 4m-Kanäle aller 54 örtlichen Zeilen aus der bereitgestellten NRW-Liste (Stand 03/2013), nach Kanal zusammengefasst und über Ortsnamen auffindbar. 117 allgemeine 2m-Kanäle nach Bundesnetzagentur, VV BOS-Funk Januar 2026, ergänzt. Keine erfundenen Bandlagen, Betriebsarten oder örtlichen 2m-Zuweisungen.
- SVG bleibt der vorhandene Importweg für Visio Desktop und Draw. Direkter VSDX-/ODG-Export wurde wegen nicht zuverlässig prüfbarer Konvertierung ausgelassen. Die vollständige FEplan-Projektdatei bleibt für die weitere Arbeit in FEplan vorgesehen.

Prüfungen: 97 Fachtests und 17 Browserabläufe; TypeScript und Produktionsbuild. Nummernsortierung, Führungsfahrzeuge, Kontextmenü, Suchkürzel, analoge Kanäle, gemeinsame Vorgaben, alte Vorgabendateien, vertikale Rufgruppen, PDF und Offlinebetrieb sind abgedeckt. Kontrollierter PWA-Wechsel 1.4 → 1.5 mit gespeicherten Testdaten: Projektinhalte, eigene Rufgruppen, Favoriten und manuelle/fixierte Positionen bleiben erhalten; Vorgaben sind synchronisiert.

---

# FunkPlan BOS 1.4 – Gemeinsame Funkverbindungen und Darstellung

- Gemeinsame Rufgruppenfelder am Verzweigungspunkt; bei vertikalen Listen am ersten Abzweig. Mehrere Rufgruppen bleiben als einzelne Sechsecke nebeneinander auf derselben Leitung, mit einem gemeinsamen verschiebbaren Anker. Nachträgliche Änderungen der Rufgruppenbreite berechnen die nötigen Abstände neu.
- Dezente Hintergrundstreifen gemäß den Nutzerkreis-Farben der bereitgestellten Taschenkarte. Layout und Exporte verwenden dieselbe Geometrie und Farbzuordnung.
- Interne Rufgruppen in der seitlichen Informationstabelle. Leere Organisationen bleiben auch bei aktivierten Ausfüllzeilen unsichtbar.
- Ergänzte Objektfunkgruppen 382/383 und 385/386 ohne Stern nach Fußnote 57 des Konzepts.
- Druckmetadaten rechtsbündig; linker Textblock vertikal am linksbündig platzierten Logo zentriert.
- Eigener SVG-Import nur im Bereich „Eigene Symbole“. Icons für die vier Anordnungsaktionen im Kontextmenü; Gruppenrahmen einige Pixel tiefer und mit Abstand zu nahen Querleitungen.
- Gleichnamige Katalogeinträge je Betriebsart in der Standardansicht unabhängig von Groß-/Kleinschreibung zusammengefasst. Eigene Einträge, Favoriten und bestehende Projektzuweisungen bleiben erhalten. Neue Dubletten werden erkannt. Favoriten werden über einen vorbereiteten Namensindex zugeordnet.

Prüfungen: 86 Fachtests und 15 Browserabläufe; TypeScript und Produktionsbuild. Zusätzliche Abdeckung für erste Verzweigungen, nebeneinander liegende Sechsecke, Farben, interne Angaben, leere Organisationen, Druckkopf mit Logo, eigene Schreibvarianten und Favoriten, Importoberfläche, Objektfunkgruppen und Kontextmenü-Icons.

---

# FunkPlan BOS 1.3 – Rufgruppen, Angaben und freie Gestaltung

- Regions-/Organisationsfilter korrigiert: gemeinsame BOS-/Poolgruppen bleiben passend sichtbar, DMO-Bereiche sind den richtigen Organisationen zugeordnet, Nicht-TMO-Modi verwenden keine Ortsfilter. Unpassende Filter werden beim Wechsel bereinigt; die entfallenen Hinweise und Zähler sind aus der Katalogoberfläche entfernt.
- Regionale Poolgrundkontingente für alle 54 Gebiete nach IdF-Systematik, Gemeindezahl und Bevölkerung ergänzt. Weitere belegte TBZ-, EURO-, EUCOM-, ATF-, Polizei-, Hilfsorganisations- und Sondergruppen aufgenommen. Örtliche Werkfeuerwehr-Zuschläge außerhalb der bekannten Duisburger Liste bleiben ergänzbar.
- Nummer vor Bezeichnung, anschließend Zeichen und weitere Angaben. Gemeinsames Feld Kurzbezeichnung / OPTA unter dem Symbol; vorhandene getrennte Werte bleiben bei der Zusammenführung erhalten. Organisation ist bei neuen Elementen leer und erscheint ausgefüllt in den Informationen. Der erklärende Text zur Stärkesumme entfällt.
- Die bestehende Option für leere angelegte Zusatzfelder ist verständlicher beschriftet und erklärt.
- Druckkopf kompakt mit Metadaten rechts; zusätzliche Blatt-/Formatbezeichnung und Plannummer entfallen im Ausdruck.
- Verbindungsweg per blauem Griff oder Pfeiltasten verschiebbar, mit freier Vorschau, gespeicherten Wegpunkten, Undo und Zurücksetzen auf automatische Führung.
- Benannte, dezent farbige Gruppenrahmen mit auswählbaren Mitgliedern; sie folgen den Elementen und sind in Projektdatei, Vorlage und Export enthalten.

Prüfungen: 76 Fachtests und 13 Browserabläufe; TypeScript und Produktionsbuild. Zusätzliche Abdeckung für kombinierte Rufgruppenfilter, Ortskontingente, leere Organisation, Zusammenführung alter Kennungen, Ausfüllzeilen, rechten Druckkopf, Ziehen von Verbindungswegen, Gruppenrahmen, Wiederherstellung und PDF-Export.

---

# FunkPlan BOS 1.2 – Darstellung und Linienführung

- Einheitliche Grundbreite und Mindesthöhe; Bezeichnungen sind mittig, einzeilig und vollständig. Lange Bezeichnungen verwenden kleinere Schrift bis 12 px, erst danach wächst der Kasten.
- Kurzbezeichnungen stehen in einem eigenen Bereich mittig unter dem taktischen Zeichen.
- Zusatzinformationen, OPTA und Mannschaftsstärke erhalten feste Innenabstände. Tabellenrahmen und Außenrahmen liegen auseinander; Werte und lange Feldbezeichnungen bleiben im Kasten.
- Horizontale Unterelemente verwenden dieselbe Verteilerlinie; Eltern sind an den tatsächlichen Kindknoten ausgerichtet. Vertikale Listen erhalten bündige Kinder rechts einer geraden Stammleitung. Hohe seitliche Teilbäume werden berücksichtigt.
- Freie Verbindungen wählen kurze orthogonale Wege. Redundante Punkte und Knicke entfallen; Rufgruppenfelder liegen auf freien Linienabschnitten.
- PDF-Titel und Feldbezeichnungen verwenden eine vom Export unterstützte Fettschrift; die unbeabsichtigte Ersatzschrift entfällt.
- Bestehende automatische Anordnungen werden einmalig aktualisiert. Manuelle und fixierte Positionen sowie alle Projektinhalte bleiben erhalten.

Prüfungen: 65 Fachtests, 10 Browserabläufe, TypeScript und Produktionsbuild. Zusätzliche Prüfungen decken Titel ohne Umbruch, Feld-/Textgrenzen im Browser, Bildschirmausgabe, A4-PDF, verschachtelte vertikale/horizontale Listen, hohe seitliche Informationskästen und die Übernahme älterer Positionen ab.

---

# FunkPlan BOS 1.1 – Änderungen und Prüfstand

- Regionale TMO-Basisgruppen aller 54 NRW-Gebiete, städtische Poolgrundkontingente und Duisburg bis DU_26. Stadt-/Funktionsnamen und ELW-/WLF-Abkürzungen sind durchsuchbar.
- Speichern eigener Rufgruppen: sichtbare Schaltfläche, kein Fokusverlust beim Bearbeiten, Filterrücksetzung und sofort auffindbarer gespeicherter Eintrag. Neue Projekte behalten die lokalen Kataloge und Favoriten.
- Drucklayout ohne untere Legende/Schriftfeld. Version, Bearbeitung, Stand und Datumsangaben stehen oben. Elemente sind vollständig eingerahmt, ohne sichtbare Zusatzinformationen schmal und mit kleineren Abständen angeordnet. Lange Feldbezeichnungen erhalten eigenen Platz statt den Inhalt zu überdecken.
- OPTA statt „Funk“, direkt erreichbare Ansprechpartner-/Telefonfelder, getrennte Stärkefelder mit berechneter unterstrichener Summe.
- Neutrale seitliche Elemente links/rechts und allgemeine Unterelemente; nur automatische Bezeichnungen folgen einem Typwechsel. Freie Kommunikation erhält eine Zielauswahl und vermeidet Duplikate bestehender Verbindungen.
- Korrigierte generische Grundzeichen, Organisationsfarben und ein Zeichengenerator mit Grundform, Größenordnung, Zusatzzeichen und Beschriftung.
- Projektlogo im Eigenschafteneditor und portable Vorgaben einschließlich Kopfzeile und Logo. Quellen & Hilfe gekürzt und Bedienhinweise erweitert.
- Bestehende Projektdateien bleiben lesbar. Manuelle/fixierte Positionen, eigene Symbole, Kontakte, eigene Rufgruppen und Favoriten werden beibehalten.

Prüfungen: 51 Fachtests sowie 9 Browserabläufe; TypeScript und Produktionsbuild erfolgreich. Die Browserabläufe decken regionale/eigene Rufgruppen, Filter, Projektwechsel, Kontakte, Typwechsel, Stärke, Vorgabendateien mit Logo, Zeichengenerator, freie Verbindungen, Offlinebetrieb und PDF-Export bis 120 Elemente ab.

Die regionalen Listen sind weiterhin keine vollständige Musterprogrammierung: Lokale Zusatzkontingente außerhalb der belegten Bereiche werden nicht erfunden.

---

# Prüfstand – FunkPlan BOS 1.0

Stand: 07.12.2026.

## Umgesetzt

- Deutscher React-/TypeScript-Editor mit Organisationsbaum, Eigenschafteneditor und React Flow.
- Getrennte Unterstellungs- und Kommunikationsmodelle, gemeinsame Mehrpunktknoten, bis zu drei Kommunikationswege je Gruppe und interne Rufgruppen.
- Kombinierte horizontale, vertikale und seitliche Anordnung, manuelles Positionieren, Fixieren, Teilstruktur-Anordnung und Undo/Redo.
- 661 BBK/BABZ-SVGs mit Metadaten, durchsuchbare Kategorien und bereinigter eigener SVG-Import.
- Individuelle Informationsfelder, leere Ausfüllfelder, Sichtbarkeitsoptionen, Funkrufnamen und Stärkeangaben.
- Dokumentierter NRW-Katalogauszug, eigene Einträge, JSON/CSV-Import, Export und persistente Favoriten.
- IndexedDB-Sitzungswiederherstellung, portable Projektdateien, Vorlagen und Anwendungsvorgaben.
- Gemeinsame SVG-Geometrie für Bildschirm, Druckvorschau und Exporte; A4–A0, Hoch-/Querformat, Planrahmen, Schriftfeld, Logo und Legende.
- PDF mit echten Texten und Vektoren, SVG, PNG mit wählbarer Auflösung und optional transparenter Skizze.
- Offline-PWA, bewusst ausgelöste Versionsaktualisierung und GitHub-Pages-Workflow.

## Durchgeführte Prüfungen

- TypeScript Strict Mode und Produktionsbuild erfolgreich.
- 38 automatisierte Fachtests erfolgreich: Projektvalidierung, Ablehnung nicht unterstützter Versionen, sichere SVG-Verarbeitung, gemeinsame Kommunikation, gemischtes Layout, Druckformate, Katalogaktualisierung, IndexedDB, Undo/Redo und unabhängige Duplikate.
- 5 Browserabläufe mit installiertem Google Chrome erfolgreich: vollständiger Bearbeitungs-/Exportablauf, Offlinebetrieb einschließlich PDF-Modul, Import eigener Symbole mit Wiederherstellung, Betrieb unter `/funkplan-bos/` einschließlich Offlinefunktion sowie PDF-Ausgaben mit 1, 40 und 120 Elementen.
- PDFKit bestätigt echte auslesbare Textinhalte, eine Seite je Ausgabe und korrekte Seitengrößen A4, A2, A1 und A0. Im großen Export ist auch „Prüfelement 120“ enthalten.
- Keine externen HTTP-Anwendungsanfragen im geprüften Browserablauf.
- Separater Produktionsbuild ohne BBK-Grafiken erfolgreich; das Grafikpaket wird dabei aus dem Bundle entfernt.
- `npm audit`: keine bekannten Schwachstellen in den installierten Abhängigkeiten nach Korrektur der indirekten Build-Abhängigkeit.

Die Vite-Ausgabe enthält einen Größenhinweis zum Hauptbundle, das das vollständige SVG-Paket enthält, sowie einen Bibliothekshinweis zur React-Compiler-Direktive. Beide verhindern den Build nicht. Der PDF-Code wird erst bei Bedarf geladen und ist im Offlinecache enthalten.

## Dokumentierte Grenzen

- Einseitige Druckausgabe mit Skalierung. Mehrseitiges Kacheln und freier Drucklayout-Editor sind nicht enthalten.
- Frei veränderte Positionen und beliebige Querbeziehungen können Kollisionen verursachen; erkannte Konflikte werden als Hinweise ausgegeben. Ein allgemeiner kreuzungsfreier Graph-Router ist nicht implementiert.
- Der Rufgruppenkatalog ist ein Auszug, keine vollständige regionale Musterprogrammierung oder Freigabeprüfung.
- Zeichenbasis ist das bereitgestellte BBK/BABZ-Paket als überarbeitete Empfehlung. Organisationsbezogene Einführungsvorgaben werden nicht automatisch geprüft.
- Browserprüfung lokal mit Chrome. Die Anwendung verwendet browserübergreifende Webstandards; eine separate manuelle Abnahme in Edge und Firefox steht aus.
- Veröffentlichungsziel: öffentliches Repository `Starfire8445/FunkPlan-BOS` und GitHub Pages unter `https://starfire8445.github.io/FunkPlan-BOS/`. Jeder Push auf `main` durchläuft Fachtests, Build und Browserprüfungen vor dem Deployment.
- Anwendungslizenz: MIT als dokumentierte Option; endgültige Rechteinhaber-/Lizenzfestlegung steht aus. BBK-Zeichen und Drittanbieter bleiben separat behandelt.
