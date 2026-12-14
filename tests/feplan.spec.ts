import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
async function snapshot(page: Page) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  return JSON.parse(await readFile((await (await pending).path())!, "utf8"));
}

test("FEplan sortiert Nummern und Führungsfahrzeuge und ergänzt Leitstelle, Bereitstellungsraum sowie neutrale Geschwister", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".app-brand")).toHaveText("FEplan");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  const p = await snapshot(page),
    base = p.nodes[1];
  p.nodes = ["Einsatzleitung", "Zehn", "Zwei", "Eins", "Führungsfahrzeug"].map(
    (label, i) => ({
      ...structuredClone(base),
      id: `sort-${i}`,
      label,
      number: ["", "10", "2", "1", ""][i],
      kind:
        i === 0 ? "Einsatzleitung" : i === 4 ? "Fahrzeug" : "Einsatzabschnitt",
      commandVehicle: i === 4,
      fields: [],
      organization: "",
      internalTalkgroups: [],
      shortName: "",
      callsign: "",
      childrenLayout: "vertical",
    }),
  );
  p.hierarchy = p.nodes.slice(1).map((n: any, i: number) => ({
    id: `sort-h-${i}`,
    parentId: "sort-0",
    childId: n.id,
    placement: "main",
    order: i,
  }));
  p.positions = {};
  p.communications = [];
  p.areas = [];
  page.once("dialog", (d) => d.accept());
  await page.locator(".app-shell > input[type=file]").setInputFiles({
    name: "Sortierung.feplan.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(p)),
  });
  await expect(page.locator(".react-flow__node")).toHaveCount(5);
  await page
    .getByRole("button", { name: "Automatisch anordnen", exact: true })
    .click();
  const arranged = await snapshot(page);
  const ys = ["sort-4", "sort-3", "sort-2", "sort-1"].map(
    (id) => arranged.positions[id].y,
  );
  expect(ys).toEqual([...ys].sort((a, b) => a - b));
  await page.locator(".tree-name").filter({ hasText: "Zwei" }).click();
  const number = page.getByRole("spinbutton", { name: "Nummer", exact: true });
  await expect(number).toHaveValue("2");
  await number.press("ArrowUp");
  await number.press("Tab");
  await expect(number).toHaveValue("3");
  await expect(
    page.getByRole("button", { name: "Reihenfolge früher", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Später", exact: true }),
  ).toBeDisabled();
  await page
    .locator('.react-flow__node[data-id="sort-0"]')
    .click({ button: "right" });
  await page
    .getByRole("button", { name: "Leitstelle hinzufügen", exact: true })
    .click();
  await expect(page.getByLabel("Elementtyp", { exact: true })).toHaveValue(
    "Leitstelle",
  );
  await expect(page.locator(".react-flow__node")).toHaveCount(6);
  await page
    .locator(".tree-name")
    .filter({ hasText: "Einsatzleitung" })
    .click();
  await page
    .locator('.react-flow__node[data-id="sort-0"]')
    .click({ button: "right" });
  await page
    .getByRole("button", {
      name: "Bereitstellungsraum hinzufügen",
      exact: true,
    })
    .click();
  await expect(page.getByLabel("Elementtyp", { exact: true })).toHaveValue(
    "Bereitstellungsraum",
  );
  await page
    .locator('.react-flow__node[data-id="sort-3"]')
    .click({ button: "right" });
  await page
    .getByRole("button", { name: "Gleichgeordnetes Element", exact: true })
    .click();
  await expect(page.getByLabel("Bezeichnung", { exact: true })).toHaveValue(
    "Neues Element",
  );
  const next = await snapshot(page),
    lts = next.nodes.find((n: any) => n.kind === "Leitstelle");
  expect(
    next.hierarchy.some(
      (r: any) => r.parentId === lts.id && r.childId === "sort-0",
    ),
  ).toBe(true);
  expect(
    next.hierarchy.some(
      (r: any) => r.parentId === "sort-0" && r.childId === next.nodes.at(-1).id,
    ),
  ).toBe(true);
  const firstFree = next.nodes.at(-1).id;
  await page
    .getByLabel("Bezeichnung", { exact: true })
    .fill("Freies Element A");
  await page.getByLabel("Bezeichnung", { exact: true }).press("Tab");
  await page
    .locator(`.react-flow__node[data-id="${firstFree}"]`)
    .click({ button: "right" });
  await page
    .getByRole("button", { name: "Gleichgeordnetes Element", exact: true })
    .click();
  await page
    .getByLabel("Bezeichnung", { exact: true })
    .fill("Freies Element B");
  await page.getByLabel("Bezeichnung", { exact: true }).press("Tab");
  await expect(
    page.getByRole("button", { name: "Reihenfolge früher", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Reihenfolge früher", exact: true })
    .click();
  const reordered = await snapshot(page),
    secondFree = reordered.nodes.at(-1).id;
  expect(reordered.positions[secondFree].y).toBeLessThan(
    reordered.positions[firstFree].y,
  );
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await page
    .locator(".paper")
    .screenshot({ path: testInfo.outputPath("feplan-sortierung.png") });
});

test("Fahrzeugkürzel und analoge 4m-/2m-Kanäle sind im Katalog auffindbar", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await page
    .getByRole("button", { name: "Taktische Zeichen", exact: true })
    .click();
  const search = page.getByRole("textbox", { name: "Bibliothek durchsuchen" });
  for (const query of [
    "RW",
    "WLF",
    "LF",
    "HLF",
    "ELW1",
    "LF20",
    "GW-L2",
    "BtKombi",
  ]) {
    await search.fill(query);
    await expect(page.locator(".symbol-tile"), query).not.toHaveCount(0);
  }
  await search.fill("RW");
  const names = await page.locator(".symbol-tile span").allTextContents();
  expect(names.every((name) => name.includes("Rüstwagen"))).toBe(true);
  await page
    .getByRole("button", { name: "Rufgruppenkatalog", exact: true })
    .click();
  await page
    .getByLabel("Betriebsart", { exact: true })
    .selectOption("Analogfunk");
  await expect(page.getByLabel("Region", { exact: true })).toHaveCount(0);
  await search.fill("Duisburg");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText([
    "4m Kanal 467 G/U",
    "4m Kanal 496 G/U",
  ]);
  await search.fill("2m 50");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "2m Kanal 50 W/U",
  );
  await search.fill("2m 125");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "2m Kanal 125",
  );
});

test("analoge G/W- und U/O-Kombinationen sind sichtbar, änderbar und bleiben gespeichert", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await page.locator(".tree-name").first().click();
  await page
    .getByRole("button", { name: "Rufgruppenkatalog", exact: true })
    .click();
  await page
    .getByLabel("Betriebsart", { exact: true })
    .selectOption("Analogfunk");
  await page
    .getByRole("textbox", { name: "Bibliothek durchsuchen" })
    .fill("4m 467");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "4m Kanal 467 G/U",
  );
  await page.locator(".talkgroup-select").click();
  const setting = page.getByLabel("Betriebsart / Bandlage 1", { exact: true });
  await expect(setting).toHaveValue("G/U");
  for (const choice of ["G/O", "W/U", "bG/U", "W/O"]) {
    await setting.selectOption(choice);
    await expect(
      page.getByLabel("Rufgruppe / Erreichbarkeit 1", { exact: true }),
    ).toHaveValue(`4m Kanal 467 ${choice}`);
  }
  const saved = await snapshot(page);
  expect(saved.nodes[0].internalTalkgroups[0].name).toBe("4m Kanal 467 W/O");
  await expect(
    page.getByRole("status").filter({ hasText: "Lokal gespeichert" }),
  ).toBeVisible();
  await page.reload();
  await page.locator(".tree-name").first().click();
  await expect(
    page.getByLabel("Betriebsart / Bandlage 1", { exact: true }),
  ).toHaveValue("W/O");
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await expect(page.locator(".paper")).toContainText("W/O");
});
