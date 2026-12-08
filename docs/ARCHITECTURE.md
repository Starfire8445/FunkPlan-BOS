# Architektur

## Getrennte Schichten

| Bereich | Datei / Verzeichnis | Verantwortung |
|---|---|---|
| Fachmodell | `src/domain/model.ts` | Versionierte Zod-Schemata, typisierte Elemente, Unterstellungen und Mehrpunktkommunikation |
| Zustand | `src/state/store.ts` | Atomare Änderungen, Modellprüfung, Undo/Redo, Auswahl und Bibliotheksvorgaben |
| Layout | `src/domain/layout.ts` | Größen aus sichtbaren Inhalten, Teilbaum-Packung, horizontale/vertikale/seitliche Anordnung |
| Szene und Routing | `src/render/scene.ts`, `routing.ts`, `manual-routing.ts` | Eigenständige SVG-Geometrie, gemeinsame Busse und Kommunikationsfelder |
| Prüfung | `src/domain/validation.ts` | Struktur, Katalogverweise, Überlappungen, Linienkollisionen und Druckgrenzen |
| UI | `src/ui/` | Bibliotheken, Eigenschaften, React-Flow-Interaktion, Druckvorschau und Einstellungen |
| Speicherung | `src/lib/db.ts` | IndexedDB, geordnete Schreiboperationen und Wiederherstellung |
| Import | `src/lib/files.ts`, `sanitize.ts` | Formatversionen, validierte Referenzen, SVG-Bereinigung und CSV/JSON |
| Ausgabe | `src/render/print.ts`, `src/lib/export.ts` | Gemeinsames SVG-Drucklayout, Vektor-PDF, PNG und SVG |

Ein OrganizationNode besitzt keine implizite organisatorische Unterstellung in einer React-Flow-Position. HierarchyRelation speichert die fachliche Zuordnung separat. Das Bewegen eines Elements verändert ausschließlich NodePosition. CommunicationGroup speichert Quelle, mehrere Ziele und bis zu drei Talkgroups. Diese Gruppe wird als eine Verbindung mit mehreren Ästen gezeichnet. Die bis zu drei Rufgruppenfelder folgen der Anordnung der Haupt-Unterelemente: horizontal nebeneinander, vertikal untereinander. Sie besitzen einen gemeinsamen Anker am Verzweigungspunkt; bei vertikalen Listen sitzt das erste Sechseck am ersten Abzweig.

## Layoutentscheidung

Ein spezialisierter deterministischer Layoutalgorithmus ersetzt ELK. Für Baumstrukturen mit horizontalen Ebenen, vertikalen Listen und seitlichen Stabsstellen können Teilbaumrechtecke direkt zusammengefügt werden. Elemente verwenden eine Grundbreite von 280 px und eine Mindesthöhe von 160 px. Bezeichnungen bleiben einzeilig, zentriert und vollständig; bei langen Titeln sinkt die Schrift bis 12 px, danach wächst die Breite. Informationshöhen werden anhand derselben Zeilenumbrüche und einer deterministischen Helvetica-/Arial-Breitenmetrik im SVG-Renderer bemessen. Innenrahmen sind um 8 px eingerückt. Die Kurzbezeichnung hat einen eigenen Bereich mittig unter dem Symbol. Lange Feldbezeichnungen werden oberhalb ihrer Werte angeordnet. Seitliche Teilbäume erhalten eigenen Raum; darunterliegende Ebenen berücksichtigen ihre Höhe.

`ordering.ts` priorisiert Führungsfahrzeuge, anschließend numerische Nummern und bei Gleichstand die bestehende Reihenfolge. Die Originalzeichen bleiben unverändert; `symbol-search.ts` ergänzt Suchkürzel mit einer reproduzierbaren vollständigen CSV-Prüfliste.

Größenänderungen lösen eine Neuberechnung aus. Bei normalen Bearbeitungen werden manuelle und fixierte Positionen übernommen. Eine ausdrücklich ausgelöste Anordnung setzt manuelle Positionen zurück, fixierte Positionen bleiben erhalten. Das Fachmodell bleibt unabhängig und kann später mit ELK oder einem anderen Layoutverfahren verwendet werden.

Die orthogonale Linienführung wird aus der aktuellen Szene abgeleitet. Vertikale Listen erhalten eine durchgehende Stammleitung auf der Mittellinie des übergeordneten Elements und bündige Kindknoten rechts davon. Horizontale Ebenen erhalten eine gemeinsame Verteilerlinie oberhalb aller zugehörigen Teilbäume. Diese Achsen werden aus allen Geschwistern berechnet, auch bei getrennten Kommunikationsgruppen. Seitliche Elemente werden möglichst mit einer geraden Linie angeschlossen. Freie Verbindungen wählen kurze orthogonale Wege über freie Anschlussseiten, mit Aufschlag für zusätzliche Knicke. Kommunikationsfelder werden auf freien Linienabschnitten platziert. Die Kollisionsprüfung meldet insbesondere durch manuelle Eingriffe entstandene Konflikte; es handelt sich nicht um einen allgemeinen mathematisch kreuzungsfreien Graph-Router.

Gruppenrahmen besitzen eine explizite Mitgliederliste. Ihre rechteckigen Grenzen folgen den aktuellen Mitgliedspositionen einschließlich Informationsfeldern. Sie ändern weder Unterstellungen noch Kommunikation und werden als Hintergrund vor Linien und Elementen gezeichnet.

Ein manuell gewählter Verbindungsweg verwendet einen gemeinsamen Wegpunkt. Quelle und Empfänger bleiben über kurze orthogonale Teilwege angeschlossen; ein auf einem Element abgelegter Wegpunkt wird auf eine freie Position versetzt. Der blaue Griff bietet eine lokale Vorschau während des Ziehens; erst Loslassen erzeugt einen Undo-Schritt. Pfeiltasten verschieben den fokussierten Griff in 10-Pixel-Schritten. Zurücksetzen stellt die automatische Führung wieder her.

`src/domain/radio-display.ts` teilt die Geometrie der Sechsecke zwischen Layout und Renderer. Farben folgen den in der Taschenkarte gezeigten Nutzerkreisen; mehrere Farben werden als dezent getönte Streifen innerhalb des Sechsecks gezeichnet. Eigene freie Namen ohne bekannte Zuordnung bleiben weiß. Interne Rufgruppen werden als Informationszeile „Intern“ gerendert.

## Ausgabe

Bildschirmknoten und Druckknoten stammen aus derselben SVG-Geometrie. Die Druckvorschau ist das spätere Export-SVG. jsPDF mit SVG2PDF übersetzt Zeichen, Pfade und Texte in PDF-Vektoren; es wird kein Screenshot der Zeichenfläche angefertigt. Ein Benutzerlogo bleibt ein eingebettetes Rasterbild. PNG wird aus der gleichen SVG-Szene gerastert.

Drucklayoutmaße sind Millimeter, Szenenmaße logische Pixel. Kopfzeile einschließlich Planmetadaten wird in Millimetern gezeichnet, nur die Szene erhält den berechneten Skalierungsfaktor. Die Ausgabe verweigert versehentlichen Beschnitt bei zu großer manueller Skalierung.

## Datensicherheit und Wartbarkeit

Projektangaben und Anwendungsvorgaben werden mit `settings.ts` in beiden Ansichten gemeinsam bearbeitet. Store-Commits, Laden und Undo/Redo aktualisieren die persistierten Vorgaben, ohne Bibliothekseinträge zu verändern. Ältere Datei-/Datenbankkennungen bleiben trotz Software-Umbenennung erhalten.

Alle Browserdaten bleiben im jeweiligen Ursprung. Schreiboperationen werden serialisiert, damit eine Löschung nicht durch bereits ausstehende Schreiboperationen rückgängig gemacht wird. Projektimporte prüfen Format, Version, Schema, eindeutige Referenzen und Zyklen. Unbekannte zukünftige Versionen werden abgelehnt.

SVGs werden mit DOMPurify bereinigt und anschließend auf aktive Inhalte, Animation, externe Referenzen und CSS-Ressourcen reduziert. Benutzertext wird vor der SVG-Erzeugung XML-maskiert. Quellen und eigene Grafiken werden nicht zu einer gemeinsamen pauschalen Lizenz zusammengefasst.

Die Anwendung benutzt keine Datenintegration, Webfonts oder Tracking-Endpunkte. Die PWA hält die statische Anwendung vor. Der Service-Worker-Updatepfad erzwingt keinen ungefragten Reload während der Bearbeitung.

Die indirekte `glob`-Abhängigkeit von `workbox-build` ist auf die korrigierte Version 15.0.2 festgelegt. Die verwendete `globSync`-Schnittstelle wurde anhand des installierten Buildcodes geprüft; Produktionsbuild, Precache-Erzeugung und Offline-Browsertests funktionieren mit dieser Überschreibung. Abhängigkeiten sind exakt versioniert und über `package-lock.json` reproduzierbar.
