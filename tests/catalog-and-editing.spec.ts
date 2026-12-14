import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
async function snapshot(page: Page) {
  const p = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  return JSON.parse(await readFile((await (await p).path())!, "utf8"));
}
test("Region und Organisation finden Ortsrufgruppen; allgemeine Betriebsarten zeigen keinen Regionsfilter", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Rufgruppenkatalog öffnen" }).click();
  await expect(page.locator(".library-scroll")).not.toContainText(
    "Dokumentierter Auszug",
  );
  await expect(page.locator(".library-scroll")).not.toContainText(
    "Auswahl weist zu",
  );
  await page.getByLabel("Betriebsart", { exact: true }).selectOption("TMO");
  await page.getByLabel("Region", { exact: true }).selectOption("Duisburg");
  await page
    .getByLabel("Organisation", { exact: true })
    .selectOption("Feuerwehr");
  for (const name of ["DU_Fw", "DU_BOS", "DU_26"])
    await expect(
      page.locator(".talkgroup-select [data-radio-name]", {
        hasText: new RegExp(`^${name}$`),
      }),
    ).toBeVisible();
  await page
    .getByLabel("Kategorie", { exact: true })
    .selectOption("Regional · Pool");
  await page.getByLabel("Betriebsart", { exact: true }).selectOption("DMO");
  await expect(page.getByLabel("Region", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("Kategorie", { exact: true })).toHaveValue("");
  await expect(
    page.locator(".talkgroup-select [data-radio-name]", {
      hasText: /^307_F\*$/,
    }),
  ).toBeVisible();
  await page
    .getByLabel("Organisation", { exact: true })
    .selectOption("Rettungsdienst");
  await expect(
    page.locator(".talkgroup-select [data-radio-name]", {
      hasText: /^603_R\*$/,
    }),
  ).toBeVisible();
  for (const mode of [
    "TMOa",
    "Telefon",
    "Mobiltelefon",
    "Analogfunk",
    "Sonstige",
  ]) {
    await page.getByLabel("Betriebsart", { exact: true }).selectOption(mode);
    await expect(page.getByLabel("Region", { exact: true })).toHaveCount(0);
  }
  await page.getByLabel("Betriebsart", { exact: true }).selectOption("TMO");
  await expect(page.getByLabel("Region", { exact: true })).toHaveValue("");
});

test("Elementfelder folgen der neuen Reihenfolge und leere Zusatzfelder werden nachvollziehbar angezeigt", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await page.getByRole("button", { name: "Neu", exact: true }).click();
  await page.getByRole("button", { name: "Leeres Projekt anlegen" }).click();
  await page
    .getByRole("button", { name: "Einsatzleitung hinzufügen", exact: true })
    .click();
  await expect(page.getByLabel("Organisation", { exact: true })).toHaveValue(
    "",
  );
  await expect(
    page.getByLabel("OPTA / Funkrufname", { exact: true }),
  ).toHaveCount(0);
  const fieldOrder = await page
    .locator(".right-sidebar input[aria-label]")
    .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(fieldOrder.indexOf("Nummer")).toBeLessThan(
    fieldOrder.indexOf("Bezeichnung"),
  );
  await page
    .getByLabel("Organisation", { exact: true })
    .fill("Feuerwehr Musterstadt");
  await page.getByLabel("Organisation", { exact: true }).press("Tab");
  await page
    .getByLabel("Kurzbezeichnung / OPTA", { exact: true })
    .fill("ELW 1");
  await page.getByLabel("Kurzbezeichnung / OPTA", { exact: true }).press("Tab");
  await expect(page.locator(".organization-graphic")).toContainText(
    "Organisation",
  );
  await expect(page.locator("[data-symbol-caption]")).toHaveText("ELW 1");
  await expect(page.locator(".right-sidebar")).not.toContainText(
    "Summe wird automatisch",
  );
  await page
    .getByRole("button", { name: "Informationsfeld ergänzen", exact: true })
    .click();
  await page.getByLabel("Feldbezeichnung", { exact: true }).fill("Zusatznotiz");
  await page.getByLabel("Feldbezeichnung", { exact: true }).press("Tab");
  await expect(page.locator(".organization-graphic")).not.toContainText(
    "Zusatznotiz",
  );
  await page
    .getByLabel("Leere Zusatzfelder als Ausfüllzeilen anzeigen", {
      exact: true,
    })
    .check();
  await expect(page.locator(".organization-graphic")).toContainText(
    "Zusatznotiz",
  );
  await expect(page.locator(".organization-graphic")).toContainText(
    "________________",
  );
});

test("benannte Gruppenrahmen und manuell verschobene Verbindungen bleiben gespeichert und im Ausdruck erhalten", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  const names = page.locator(".tree-name");
  await names.nth(1).click();
  await names.nth(2).click({ modifiers: ["ControlOrMeta"] });
  await page
    .getByRole("button", { name: "Auswahl gruppieren", exact: true })
    .click();
  await page.getByLabel("Gruppenname", { exact: true }).fill("Führung Nord");
  await page.getByLabel("Gruppenname", { exact: true }).press("Tab");
  await expect(page.locator(".area-frames [data-area-frame]")).toHaveCount(1);
  await expect(page.locator(".area-frames")).toContainText("Führung Nord");
  const original = await snapshot(page);
  const source = original.communications[0];
  await page.locator(".tree-name").first().click();
  await page.locator(".connection-list-item").first().click();
  const handle = page.getByRole("button", {
    name: "Verbindungsweg verschieben",
    exact: true,
  });
  await expect(handle).toBeVisible();
  const b = (await handle.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 80, b.y + b.height / 2 + 50, {
    steps: 10,
  });
  await page.mouse.up();
  await expect(
    page.getByRole("button", {
      name: "Verbindungsweg zurücksetzen",
      exact: true,
    }),
  ).toBeEnabled();
  const edited = await snapshot(page);
  expect(
    edited.communications.find((c: any) => c.id === source.id).waypoint,
  ).toBeDefined();
  expect(edited.areas[0].name).toBe("Führung Nord");
  await expect(
    page.getByRole("status").filter({ hasText: "Lokal gespeichert" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".area-frames")).toContainText("Führung Nord");
  const restored = await snapshot(page);
  expect(restored.areas).toEqual(edited.areas);
  expect(restored.communications).toEqual(edited.communications);
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await expect(page.locator(".paper")).toContainText("Führung Nord");
  await expect(page.locator(".paper")).not.toContainText("MUSTER-001");
  await expect(page.locator(".paper")).not.toContainText("Blatt 1/1");
  await expect(page.locator(".paper")).not.toContainText("Querformat");
  await page
    .locator(".paper")
    .screenshot({ path: testInfo.outputPath("gruppenrahmen-druckkopf.png") });
  const d = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "PDF exportieren", exact: true })
    .click();
  await (await d).saveAs(testInfo.outputPath("gruppen-und-verbindung.pdf"));
});
