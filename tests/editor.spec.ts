import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";

test("bearbeitet, speichert, stellt wieder her und exportiert vektorbasierte Führungsunterlagen", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      !r.url().startsWith("http://127.0.0.1:4173/")
    )
      requests.push(r.url());
  });
  await page.goto("/");
  await expect(
    page.getByText("Brand in einer Gewerbehalle", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await expect(
    page.getByRole("button", { name: "Fernmeldeskizzen", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".canvas-title")).toHaveText("Fernmeldeskizzen");
  await expect(page.locator(".workspace-heading")).not.toContainText(
    /Fiktive Musterplanung|Alle Änderungen bleiben auf diesem Gerät/,
  );
  const sampleCard = page
    .locator(".communication-label [data-radio-chip]")
    .filter({ hasText: /^MUSTER_FÜHRUNG$/ });
  await expect(sampleCard.locator("[data-radio-background]")).toHaveAttribute(
    "fill",
    "#99cf53",
  );
  await expect(sampleCard.locator("[data-radio-color]")).toHaveCount(3);
  await expect(
    page.getByRole("status").filter({ hasText: "Lokal gespeichert" }),
  ).toBeVisible();
  await page
    .locator(".tree-name")
    .filter({ has: page.locator("strong", { hasText: /^Einsatzleitung$/ }) })
    .click();
  const label = page.getByLabel("Bezeichnung", { exact: true });
  await label.fill("Einsatzleitung Test");
  await label.press("Tab");
  await expect(
    page.locator(".tree-name strong", { hasText: "Einsatzleitung Test" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Unterelement", exact: true }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(14);
  await page.getByLabel("Bezeichnung", { exact: true }).fill("Prüfabschnitt");
  await page.getByLabel("Bezeichnung", { exact: true }).press("Tab");
  await page
    .getByRole("button", { name: "Taktische Zeichen", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Bibliothek durchsuchen" })
    .fill("Einsatzabschnittsleiter");
  await page.locator(".symbol-tile").first().click();
  await page
    .getByRole("button", {
      name: "Kommunikationsverbindung hinzufügen",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Kommunikation frei verbinden" }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByLabel("Leitstelle Musterstadt", { exact: true })
    .check();
  await page
    .getByRole("button", { name: "Verbindung anlegen", exact: true })
    .click();
  await expect(
    page.getByText("Kommunikationsverbindung", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Freie Eingabe" }).click();
  await page.getByLabel("Rufgruppe / Erreichbarkeit 1").fill("MUSTER_TEST");
  await page.getByLabel("Rufgruppe / Erreichbarkeit 1").press("Tab");
  await page
    .getByRole("button", { name: "Rufgruppenkatalog", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Bibliothek durchsuchen" })
    .fill("307_F");
  await page
    .getByRole("button", { name: "307_F* als Favorit umschalten", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Rufgruppenfavoriten", exact: true })
    .click();
  await expect(
    page.locator(".talkgroup-select [data-radio-name]", { hasText: "307_F*" }),
  ).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: "Lokal gespeichert" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".react-flow__node")).toHaveCount(14);
  await expect(page.locator(".toast")).toContainText("wiederhergestellt");
  const jsonDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  const saved = await jsonDownload;
  const jsonPath = testInfo.outputPath("projekt.json");
  await saved.saveAs(jsonPath);
  const project = JSON.parse(await readFile(jsonPath, "utf8"));
  expect(project.nodes).toHaveLength(14);
  expect(project.metadata.purpose).toBe("Fernmeldeskizze");
  expect(
    project.communications.some((c: any) =>
      c.talkgroups.some((t: any) => t.name === "MUSTER_TEST"),
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await page.getByLabel("Papierformat", { exact: true }).selectOption("A1");
  await expect(page.locator(".paper > svg")).toBeVisible();
  const pdfDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "PDF exportieren", exact: true })
    .click();
  const pdf = await pdfDownload;
  const pdfPath = testInfo.outputPath("fernmeldeskizze-A1.pdf");
  await pdf.saveAs(pdfPath);
  const bytes = await readFile(pdfPath);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect(bytes.byteLength).toBeGreaterThan(10000);
  const svgDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "SVG", exact: true }).click();
  const svg = await svgDownload;
  const svgPath = testInfo.outputPath("fernmeldeskizze.svg");
  await svg.saveAs(svgPath);
  const svgText = await readFile(svgPath, "utf8");
  expect(svgText).toContain("<text");
  expect(svgText).toContain("MUSTER_FÜHRUNG");
  expect(svgText).toMatch(/data-radio-background="true"[^>]+fill="#99cf53"/);
  expect(svgText).toContain('data-radio-color="#ff0000"');
  expect(svgText).not.toContain("foreignObject");
  const pngDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "PNG", exact: true }).click();
  const png = await pngDownload;
  await png.saveAs(testInfo.outputPath("fernmeldeskizze.png"));
  await page.getByRole("button", { name: "Schließen", exact: true }).click();
  await page.screenshot({
    path: testInfo.outputPath("editor.png"),
    fullPage: true,
  });
  expect(errors).toEqual([]);
  expect(requests).toEqual([]);
});

test("lädt die Anwendung nach Erstaufruf offline aus dem Service Worker", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".brand")).toContainText("FEplan");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await expect(page.locator(".header-local")).toContainText("Offline");
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  const pdfDownload = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "PDF exportieren", exact: true })
    .click();
  expect((await pdfDownload).suggestedFilename()).toMatch(/\.pdf$/);
});

test("öffnet ein exportiertes Projekt mit eigenem sicheren Symbol vollständig", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await page.locator(".tree-name").first().click();
  await page
    .getByRole("button", { name: "Eigene Symbole", exact: true })
    .click();
  await page
    .locator('input[type="file"][accept=".svg,image/svg+xml"]')
    .setInputFiles({
      name: "Eigenes-Zeichen.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="95" height="75" fill="yellow"/><script>alert(1)</script></svg>',
      ),
    });
  await expect(
    page.locator(".symbol-tile span", { hasText: "Eigenes-Zeichen" }),
  ).toBeVisible();
  await page.locator(".symbol-tile").first().click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  const file = await download;
  const buffer = await readFile((await file.path())!);
  const data = JSON.parse(buffer.toString());
  expect(data.ownSymbols[0].svg).not.toContain("script");
  expect(data.nodes[0].symbolId).toBe(data.ownSymbols[0].id);
  await page.getByRole("button", { name: "Neu", exact: true }).click();
  await page.getByRole("button", { name: "Leeres Projekt anlegen" }).click();
  await expect(page.locator(".react-flow__node")).toHaveCount(0);
  page.once("dialog", (d) => d.accept());
  await page
    .locator('input[type="file"][accept=".json"]')
    .last()
    .setInputFiles({
      name: "Projekt.funkplan.json",
      mimeType: "application/json",
      buffer,
    });
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await page
    .getByRole("button", { name: "Eigene Symbole", exact: true })
    .click();
  await expect(
    page.locator(".symbol-tile span", { hasText: "Eigenes-Zeichen" }),
  ).toBeVisible();
});

test("funktioniert einschließlich Offlinebetrieb unter dem GitHub-Pages-Unterpfad", async ({
  page,
  context,
}) => {
  const failed: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(r.url());
  });
  await page.goto("http://127.0.0.1:4174/funkplan-bos/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  await page.getByRole("button", { name: "Einstellungen öffnen" }).click();
  const settings = page.getByRole("dialog", { name: "Einstellungen" });
  await settings
    .getByRole("button", { name: "Impressum", exact: true })
    .click();
  await expect(
    settings.getByRole("link", { name: "Drittanbieter-Lizenzhinweise" }),
  ).toHaveAttribute("href", "./third-party-notices.txt");
  await settings
    .getByRole("button", { name: "Datenschutzerklärung", exact: true })
    .click();
  await expect(settings).toContainText("IndexedDB");
  expect(failed).toEqual([]);
});

test("exportiert kleine, mittlere und große Organigramme ohne Beschnitt als PDF", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  const initial = await saved;
  const source = JSON.parse(await readFile((await initial.path())!, "utf8"));
  for (const [count, paper] of [
    [1, "A4"],
    [40, "A2"],
    [120, "A0"],
  ] as const) {
    const p = structuredClone(source);
    p.metadata.title = `PDF-Prüfung ${count} Elemente`;
    p.metadata.status = "Fiktiver Exporttest";
    p.nodes = [];
    p.hierarchy = [];
    p.communications = [];
    p.positions = {};
    for (let i = 0; i < count; i++) {
      const n = structuredClone(source.nodes[i === 0 ? 1 : 7]);
      n.id = `size-${count}-${i}`;
      n.label = `Prüfelement ${i + 1}`;
      n.number = "";
      n.fields = [];
      n.callsign = "";
      n.internalTalkgroups = [];
      n.childrenLayout = i > 0 && i < 5 ? "vertical" : "horizontal";
      p.nodes.push(n);
      if (i > 0)
        p.hierarchy.push({
          id: `relation-${i}`,
          parentId: i < 5 ? p.nodes[0].id : p.nodes[1 + (i % 4)].id,
          childId: n.id,
          placement: "main",
          order: i,
        });
    }
    if (count > 1)
      p.communications = [
        {
          id: "shared-test",
          sourceId: p.nodes[0].id,
          targetIds: p.nodes.slice(1, 5).map((n: any) => n.id),
          talkgroups: [{ mode: "TMO", name: "MUSTER_GEMEINSAM" }],
          label: "Gemeinsame Führung",
          additional: false,
        },
      ];
    page.once("dialog", (d) => d.accept());
    await page.locator('.app-shell > input[type="file"]').setInputFiles({
      name: "Exporttest.funkplan.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(p)),
    });
    await expect(page.locator(".react-flow__node")).toHaveCount(count);
    await page
      .getByRole("button", { name: "Druckvorschau", exact: true })
      .click();
    await page.getByLabel("Papierformat", { exact: true }).selectOption(paper);
    const download = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "PDF exportieren", exact: true })
      .click();
    const pdf = await download;
    const output = testInfo.outputPath(`organigramm-${count}-${paper}.pdf`);
    await pdf.saveAs(output);
    expect((await readFile(output)).subarray(0, 5).toString()).toBe("%PDF-");
    await page.getByRole("button", { name: "Schließen", exact: true }).click();
  }
});
