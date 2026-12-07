# Rufgruppenkatalog

Mitgelieferte Quellen:

- IdF NRW: **Nutzungskonzept Rufgruppen nichtpolizeiliche Gefahrenabwehr Nordrhein-Westfalen**, Version 4.1, Stand 05.10.2026 (vom Nutzer lokal bereitgestellt).
- IdF NRW: **Taschenkarte Digitalfunk BOS**, Stand 10/2026 (vom Nutzer lokal bereitgestellt).

Der Katalog enthält die konkret benannten Bereiche der Taschenkarte und weitere eindeutig benannte Gruppen des Nutzungskonzepts: regionale Basis- und Poolgruppen, NRW_RTZ, NRW_ZBV, TBZ_BOS, TBZ_NW und TBZ_UNI, DMO-F/K/R/TBZ, Marsch, EURO, EUCOM, DMO- und TMOa-Objektfunk sowie Polizei-Anrufgruppen, Bundeswehr-Pools, THW-Landesgruppen, ATF-, Aufsichtsbehörden-, Hilfsorganisations- und Sondergruppen. Platzhalter wie `Kfz_XX` werden nicht als echte Rufgruppe ausgegeben. Telefonnummern, Mobiltelefon, Analogfunk und sonstige Verbindungen können frei oder als eigene Katalogeinträge angelegt werden.

## Regionale TMO-Gruppen

Die Tabellen 1–3 liefern Vorwahlen und Systematik der fünf Basisgruppen aller 54 Gebiete. Beispielsweise sind `DU_Anruf` (2301), `DU_BOS` (2302), `DU_Fw` (2303), `DU_RD` (2304) und `DU_HiOrg` (2305) enthalten. Stadt- und Kreisnamen sowie ausgeschriebene Funktionen sind suchbar.

Die Grundkontingente der Poolgruppen ab Nummer 10 werden nach Abschnitt 3.4.3.3 abgeleitet: Gemeindenanzahl plus drei bei Kreisen; elf plus je vollendete 200.000 Einwohner bei kreisfreien Städten. Die zugrunde liegenden Gemeinde- und Bevölkerungszahlen stammen aus **IT.NRW, Bevölkerung der Gemeinden Nordrhein-Westfalens am 30. Juni 2026, Tabelle 1, Seiten 8–9**, [Originalquelle](https://statistik.nrw/system/files/statistic_reports/a12.pdf). Lizenz: Datenlizenz Deutschland – Namensnennung – Version 2.0. Die daraus abgeleiteten Grundkontingente stehen in `src/assets/regional-baseline.json`; zusätzliche Werkfeuerwehr-Kontingente sind damit nicht bestimmt. Duisburg bleibt nach lokaler Projektvorgabe bis `DU_26` ergänzt. Weitere örtliche Gruppen lassen sich importieren oder anlegen.

Polizeiliche Anrufgruppen sind nach Tabelle 6 den jeweiligen Zuständigkeitsgebieten zugeordnet, auch bei gemeinsamen Leitstellen wie Essen/Mülheim oder Wuppertal/Solingen/Remscheid. Abweichende Teilzuständigkeiten in einzelnen Gemeinden bleiben im Konzept beschrieben.

## Filter und Zuordnung

Der Organisationsfilter berücksichtigt gemeinsame BOS-Gruppen und die im Konzept aufgeführten Nutzerkreise regionaler Gruppen. DMO-Gruppen werden nach ihrem bevorzugten Nutzungsbereich unterschieden; gemeinsame Gruppen wie TBZ oder Marsch bleiben sichtbar. Die Filter sind Suchhilfen, keine Prüfung einer tatsächlichen Funkberechtigung. Außerhalb von TMO gibt es keinen Regionsfilter. Betriebsartwechsel setzen unpassende Kategorie-/Regionsfilter zurück.

Ein Klick auf einen Katalogeintrag weist ihn der ausgewählten Verbindung oder als interne Rufgruppe dem ausgewählten Element zu. Favoriten und eigene Gruppen bleiben bei Projektwechseln erhalten. Beim Wechsel der Bibliothek oder des Projekts werden Suchfilter zurückgesetzt; gespeicherte eigene Gruppen sind sofort auffindbar.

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
