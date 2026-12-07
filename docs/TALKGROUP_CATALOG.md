# Rufgruppenkatalog

Mitgelieferte Quellen:

- IdF NRW: **Nutzungskonzept Rufgruppen nichtpolizeiliche Gefahrenabwehr Nordrhein-Westfalen**, Version 4.1, Stand 05.10.2026 (vom Nutzer lokal bereitgestellt).
- IdF NRW: **Taschenkarte Digitalfunk BOS**, Stand 10/2026 (vom Nutzer lokal bereitgestellt).

Der Standardkatalog ist ein dokumentierter Auszug: NRW_RTZ_9701–9760, NRW_ZBV_9801–9860, TBZ_8301_BOS–8360_BOS, die in der Taschenkarte genannten DMO-F-, K-, R- und TBZ-Bereiche, Marsch*, vier Objektfunk-DMO-Rufgruppen und die beiden TMOa-Objektfunkbereiche. Die Schreibweise einschließlich Stern und Unterstrichen wird beibehalten.

## Regionale TMO-Gruppen

Tabelle 1 liefert die Vorwahlen aller 54 Gebietskörperschaften. Tabellen 2 und 3 liefern die gemeinsame Systematik für `Kfz_Anruf`, `Kfz_BOS`, `Kfz_Fw`, `Kfz_RD` und `Kfz_HiOrg`. Diese fünf Gruppen sind für alle Gebiete enthalten, z. B. `DU_Anruf` (2301), `DU_BOS` (2302), `DU_Fw` (2303), `DU_RD` (2304), `DU_HiOrg` (2305). Stadt-/Kreisnamen und ausgeschriebene Funktionen sind zusätzlich durchsuchbar.

Abschnitt 3.4.3.3 belegt elf Poolgruppen ab Nummer 10 als Grundstock kreisfreier Städte. Diese Gruppen von `_10` bis `_20` sind enthalten. Für Duisburg ist nach ausdrücklicher lokaler Projektvorgabe bis `DU_26` ergänzt. Zusätzliche Kontingente anderer Städte und die vollständigen Poolkontingente der Kreise sind ohne örtliche Liste nicht abschließend bestimmt. Sie werden nicht aus unbekannten Werkfeuerwehrzahlen abgeleitet und können als eigene Einträge oder Katalogdatei ergänzt werden.

Favoriten und eigene Gruppen bleiben bei Projektwechseln erhalten. Beim Wechsel der Bibliothek oder des Projekts werden Suchfilter zurückgesetzt. Eigene gespeicherte Gruppen werden unmittelbar im Katalog angezeigt.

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
