# FunkPlan BOS – Umsetzungsplan

## Fachliche Grundlage

Die mitgegebenen 661 BBK/BABZ-SVGs bilden ein austauschbares Symbolpaket. Es wird als überarbeitete Empfehlung bezeichnet, nicht als verbindlich eingeführte FwDV. Die SKK-Broschüre von Januar 2012 bleibt als Vergleichsquelle dokumentiert. Die Referenzskizzen bestimmen die orthogonale Führung, gemeinsame sechseckige Kommunikationsfelder und tabellarische Zusatzinformationen. Originaldaten aus diesen Skizzen werden nicht übernommen.

## Phasen und prüfbare Ergebnisse

1. Technische Basis: React, TypeScript strict, Vite, getrenntes Fachmodell und Zustand, relative Pfade.
2. Editor: Organisationsbaum, gemischte horizontale/vertikale Anordnung, seitliche Zuordnung, manuelles Positionieren/Fixieren, Undo/Redo, Mehrfachauswahl und Kontextmenü.
3. Symbole/Information: durchsuchbares BBK-Paket mit Quellenangabe, sicherer eigener SVG-Import, optionale individuelle Tabellenfelder.
4. Kommunikation: eigenständige gemeinsame Gruppen mit mehreren Zielen, drei Kommunikationswege pro Gruppe, zusätzliche Verbindungen, Katalog/Import/Favoriten und Freitext.
5. Speicherung: IndexedDB, Sitzungswiederherstellung, versionierte portable Projekte einschließlich eigener Symbole, Vorlagen und Vorgaben.
6. Ausgabe: gemeinsamer SVG-Szenenrenderer für Diagramm und Druck, A4–A0, Planrahmen/Schriftfeld/Legende, Vektor-PDF, SVG, PNG.
7. Qualität: Modell-, Kommunikations-, Migrations-, Persistenz- und Exporttests, Browserprüfung, Offline-PWA, Dokumentation und GitHub-Pages-Workflow.

## Architekturentscheidungen

- Ein deterministischer, eigenständiger Baumlayout-Algorithmus ersetzt ELK. Er packt tatsächlich bemessene Teilbäume, reserviert seitliche Flächen und unterstützt senkrechte Listen innerhalb waagerechter Ebenen. Das Fachmodell bleibt unabhängig davon. Diese begrenzte Problemklasse benötigt keine allgemeine Graph-Engine.
- React Flow übernimmt Interaktion und Navigation. SVG-Szene und Routing werden aus Fachmodell und Positionen abgeleitet und für Exporte wiederverwendet.
- Gemeinsame Kommunikationsgruppen sind fachliche Mehrpunktbeziehungen, keine versteckten doppelten Kanten.
- Keine Laufzeit-API, Registrierung, externen Fonts oder Telemetrie. GitHub Pages ist das vorgesehene Hosting. Kein alternatives Hosting wird angelegt.
- Regionale, nicht vollständig aus den Unterlagen bestimmbare Rufgruppen bleiben Import-/Freitextdaten. Kein angeblich vollständiger offizieller Katalog wird erzeugt.

## Status

Phasen 1–6 sind umgesetzt. Phase 7 ist hinsichtlich Offlinefunktion, automatisierter Prüfung, Dokumentation und Deployment-Vorbereitung abgeschlossen. Veröffentlichung über das öffentliche Repository `Starfire8445/FunkPlan-BOS` und den enthaltenen GitHub-Pages-Workflow. Der konkrete Prüfstand und verbleibende Grenzen stehen in [CHANGELOG.md](CHANGELOG.md).
