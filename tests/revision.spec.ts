import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
async function snapshot(page: Page) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  const file = await pending;
  return JSON.parse(await readFile((await file.path())!, "utf8"));
}
async function blank(page: Page) {
  await page.getByRole("button", { name: "Neu", exact: true }).click();
  await page.getByRole("button", { name: "Leeres Projekt anlegen" }).click();
}
test("regionale Rufgruppen und eigene Einträge bleiben nach Speichern und Projektwechsel auffindbar", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await blank(page);
  await page.getByRole("button", { name: "Rufgruppenkatalog öffnen" }).click();
  const search = page.getByRole("textbox", { name: "Bibliothek durchsuchen" });
  await page.getByLabel("Betriebsart", { exact: true }).selectOption("TMO");
  await search.fill("Duisburg Feuerwehr");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "DU_Fw",
  );
  await search.fill("Duisburg 26");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "DU_26",
  );
  await page.getByRole("button", { name: "Alle Filter zurücksetzen" }).click();
  await page.getByLabel("Betriebsart", { exact: true }).selectOption("DMO");
  await page
    .getByRole("button", { name: "Eigene Rufgruppe", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Eigene Rufgruppe" });
  await dialog.getByLabel("Rufgruppenname").pressSequentially("MUSTER_EIGEN");
  const save = dialog.getByRole("button", { name: "Rufgruppe speichern" });
  await expect(save).toBeEnabled();
  const colors = await save.evaluate((el) => ({
    color: getComputedStyle(el).color,
    bg: getComputedStyle(el).backgroundColor,
  }));
  expect(colors.color).not.toBe(colors.bg);
  await save.click();
  await expect(
    page.locator(".talkgroup-select [data-radio-name]").first(),
  ).toHaveText("MUSTER_EIGEN");
  await expect(page.getByLabel("Betriebsart", { exact: true })).toHaveValue("");
  await expect
    .poll(async () =>
      page.evaluate(
        async () =>
          new Promise<boolean>((resolve, reject) => {
            const r = indexedDB.open("funkplan-bos");
            r.onerror = reject;
            r.onsuccess = () => {
              const db = r.result;
              const q = db
                .transaction("state")
                .objectStore("state")
                .get("preferences");
              q.onsuccess = () => {
                resolve(
                  q.result?.entries?.some(
                    (e: any) => e.name === "MUSTER_EIGEN",
                  ),
                );
                db.close();
              };
            };
          }),
      ),
    )
    .toBe(true);
  await page.reload();
  await page
    .getByRole("button", { name: "Rufgruppenkatalog", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Bibliothek durchsuchen" })
    .fill("MUSTER_EIGEN");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "MUSTER_EIGEN",
  );
  await blank(page);
  await expect(
    page.getByRole("textbox", { name: "Bibliothek durchsuchen" }),
  ).toHaveValue("");
  await expect(page.locator(".talkgroup-select")).not.toHaveCount(0);
  await page
    .getByRole("textbox", { name: "Bibliothek durchsuchen" })
    .fill("MUSTER_EIGEN");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "MUSTER_EIGEN",
  );
});

test("Typwechsel, Kontakte, Stärke, Projektlogo und portable Kopfzeilen-Vorgaben funktionieren gemeinsam", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await blank(page);
  await page
    .getByRole("button", { name: "Einsatzleitung hinzufügen", exact: true })
    .click();
  await page
    .getByLabel("Elementtyp", { exact: true })
    .selectOption("Leitstelle");
  await expect(page.getByLabel("Bezeichnung", { exact: true })).toHaveValue(
    "Leitstelle",
  );
  await page.getByLabel("Bezeichnung", { exact: true }).fill("Eigene Führung");
  await page.getByLabel("Bezeichnung", { exact: true }).press("Tab");
  await page
    .getByLabel("Elementtyp", { exact: true })
    .selectOption("Einsatzleitung");
  await expect(page.getByLabel("Bezeichnung", { exact: true })).toHaveValue(
    "Eigene Führung",
  );
  await page.getByLabel("Ansprechpartner", { exact: true }).fill("Frau Muster");
  await page.getByLabel("Ansprechpartner", { exact: true }).press("Tab");
  await page
    .getByLabel("Telefonnummer", { exact: true })
    .fill("MUSTER-TELEFON");
  await page.getByLabel("Telefonnummer", { exact: true }).press("Tab");
  await page
    .getByLabel("Kurzbezeichnung / OPTA", { exact: true })
    .fill("MUSTER_OPTA");
  await page.getByLabel("Kurzbezeichnung / OPTA", { exact: true }).press("Tab");
  await page.getByLabel("Führer", { exact: true }).fill("0");
  await page.getByLabel("Unterführer", { exact: true }).fill("1");
  await page.getByLabel("Einsatzkräfte", { exact: true }).fill("1");
  await expect(
    page.getByLabel("Gesamtstärke", { exact: true }).locator("u"),
  ).toHaveText("2");
  await expect(page.locator(".organization-graphic")).toContainText("OPTA");
  await expect(page.locator("line[data-strength-total]")).toHaveCount(1);
  await page.locator(".react-flow__pane").click({ position: { x: 20, y: 20 } });
  await page
    .getByLabel("Dienststelle", { exact: true })
    .fill("Feuerwehr Prüfstadt");
  await page.getByLabel("Dienststelle", { exact: true }).press("Tab");
  await page
    .getByLabel("Bearbeiter", { exact: true })
    .fill("Musterbearbeitung");
  await page.getByLabel("Bearbeiter", { exact: true }).press("Tab");
  await page.locator(".project-logo-control input[type=file]").setInputFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aYZkAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await expect(page.getByAltText("Projektlogo", { exact: true })).toBeVisible();
  await expect(page.locator(".unit-brand")).toHaveText("Feuerwehr Prüfstadt");
  await page.getByRole("button", { name: "Einstellungen öffnen" }).click();
  await expect(page.getByLabel("Dienststelle / Organisation")).toHaveValue(
    "Feuerwehr Prüfstadt",
  );
  await expect(
    page.getByRole("button", {
      name: /auf aktuelles Projekt anwenden|als Vorgaben übernehmen|als Vorgabe speichern/,
    }),
  ).toHaveCount(0);
  const downloaded = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Vorgaben als Datei speichern" })
    .click();
  const file = await downloaded;
  const buffer = await readFile((await file.path())!);
  const settings = JSON.parse(buffer.toString());
  expect(settings.settings.service).toBe("Feuerwehr Prüfstadt");
  expect(settings.settings.logo).toMatch(/^data:image\/png/);
  await page.getByLabel("Dienststelle / Organisation").fill("Andere Einheit");
  await page.getByLabel("Dienststelle / Organisation").press("Tab");
  await expect(page.locator(".unit-brand")).toHaveText("Andere Einheit");
  await page
    .getByRole("dialog")
    .locator('input[type=file][accept=".json"]')
    .setInputFiles({
      name: "Vorgaben.json",
      mimeType: "application/json",
      buffer,
    });
  await expect(page.getByLabel("Dienststelle / Organisation")).toHaveValue(
    "Feuerwehr Prüfstadt",
  );
  await page.getByRole("button", { name: "Schließen", exact: true }).click();
  await expect(page.getByLabel("Dienststelle", { exact: true })).toHaveValue(
    "Feuerwehr Prüfstadt",
  );
  await expect(page.locator(".unit-brand")).toHaveText("Feuerwehr Prüfstadt");
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await expect(page.getByLabel("Legende anzeigen")).toHaveCount(0);
  await expect(page.locator(".paper")).toContainText("Musterbearbeitung");
  await expect(page.locator(".paper")).toContainText("0/1/1/2");
  await expect(page.locator(".paper line[data-strength-total]")).toHaveCount(1);
  await expect(page.locator(".paper")).not.toContainText("LEGENDE");
  await page.screenshot({
    path: testInfo.outputPath("druckkopf-kontakte.png"),
    fullPage: true,
  });
});

test("Zeichengenerator erstellt ein gespeichertes, zugewiesenes und exportierbares eigenes Zeichen", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await page.locator(".tree-name").first().click();
  await page
    .getByRole("button", { name: "Taktische Zeichen", exact: true })
    .click();
  const search = page.getByRole("textbox", { name: "Bibliothek durchsuchen" });
  await search.fill("ELW");
  await expect(page.locator(".symbol-tile")).not.toHaveCount(0);
  await search.fill("WLF");
  await expect(page.locator(".symbol-tile")).not.toHaveCount(0);
  await page
    .getByRole("button", { name: "Eigene Symbole", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Taktischer Zeichengenerator", exact: true })
    .click();
  await page
    .getByLabel("Name für die Bibliothek")
    .fill("Eigenes Führungsfahrzeug");
  await page.getByLabel("Grundzeichen", { exact: true }).selectOption("1.3");
  await page.getByLabel("Organisationsfarbe").selectOption("THW");
  await page.getByLabel("Größenordnung").selectOption("Staffel");
  await page.getByLabel("Beschriftung im Zeichen").fill("MUSTER");
  await page.getByLabel("Beschriftung im Zeichen").press("Tab");
  await page.screenshot({
    path: testInfo.outputPath("zeichengenerator.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Zeichen speichern", exact: true })
    .click();
  await expect(page.locator(".symbol-tile span")).toContainText(
    "Eigenes Führungsfahrzeug",
  );
  const p = await snapshot(page);
  expect(p.ownSymbols).toHaveLength(1);
  expect(p.ownSymbols[0].svg).toContain("#0055cc");
  expect(p.ownSymbols[0].svg).toContain("MUSTER");
  expect(p.nodes[0].symbolId).toBe(p.ownSymbols[0].id);
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  const pending = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "PDF exportieren", exact: true })
    .click();
  const pdf = await pending;
  await pdf.saveAs(testInfo.outputPath("eigenes-zeichen.pdf"));
  expect((await readFile((await pdf.path())!)).subarray(0, 5).toString()).toBe(
    "%PDF-",
  );
});

test("freie Kommunikation wählt Ziele ausdrücklich und seitliche Elemente bleiben neutral", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  const before = await snapshot(page);
  await page
    .getByRole("button", {
      name: "Kommunikationsverbindung hinzufügen",
      exact: true,
    })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Kommunikation frei verbinden",
  });
  await dialog.getByLabel("Einsatzleitung", { exact: true }).check();
  await expect(
    dialog.getByRole("button", { name: "Verbindung anlegen" }),
  ).toBeDisabled();
  await dialog.getByLabel("Einsatzleitung", { exact: true }).uncheck();
  await dialog.getByLabel("Bereitstellungsraum", { exact: true }).check();
  await dialog.getByLabel("Führungsunterstützung", { exact: true }).check();
  await dialog.getByRole("button", { name: "Verbindung anlegen" }).click();
  const after = await snapshot(page);
  expect(after.hierarchy).toEqual(before.hierarchy);
  expect(after.communications).toHaveLength(before.communications.length + 1);
  expect(after.communications.at(-1).targetIds).toHaveLength(2);
  await page.locator(".react-flow__node").first().click({ button: "right" });
  await page
    .getByRole("button", { name: "Seitliches Element links", exact: true })
    .click();
  await expect(page.getByLabel("Elementtyp", { exact: true })).toHaveValue(
    "Sonstiges",
  );
  await expect(page.getByLabel("Bezeichnung", { exact: true })).toHaveValue(
    "Neues Element",
  );
  await page
    .getByLabel("Elementtyp", { exact: true })
    .selectOption("Stabsstelle");
  await expect(page.getByLabel("Bezeichnung", { exact: true })).toHaveValue(
    "Stabsstelle",
  );
});
