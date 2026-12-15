import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
async function snapshot(page: Page) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  return JSON.parse(await readFile((await (await pending).path())!, "utf8"));
}

test("gemeinsame farbige Rufgruppen bleiben am ersten Abzweig; interne Angaben und Druckkopf sind ausgerichtet", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  const p = await snapshot(page),
    base = structuredClone(p.nodes[1]);
  p.metadata.title = "Rufgruppenprüfung";
  p.metadata.author = "Frau Muster";
  p.metadata.location = "Übung Nord";
  p.metadata.logo = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 100;
    c.height = 100;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#17466c";
    ctx.fillRect(0, 0, 100, 100);
    ctx.fillStyle = "white";
    ctx.font = "bold 34px Arial";
    ctx.fillText("FW", 18, 62);
    return c.toDataURL();
  });
  p.nodes = [];
  p.hierarchy = [];
  p.communications = [];
  p.positions = {};
  p.areas = [];
  for (let i = 0; i < 4; i++) {
    const n = {
      ...structuredClone(base),
      id: `n${i}`,
      label: i ? `Einsatzabschnitt ${i}` : "Einsatzleitung",
      number: "",
      organization: "",
      shortName: i ? `EA ${i}` : "EL",
      callsign: "",
      fields: [],
      internalTalkgroups: i ? [] : [{ mode: "DMO", name: "307_F*" }],
      childrenLayout: i ? "horizontal" : "vertical",
      keepEmptyFields: true,
    };
    p.nodes.push(n);
    if (i)
      p.hierarchy.push({
        id: `h${i}`,
        parentId: "n0",
        childId: n.id,
        placement: "main",
        order: i,
      });
  }
  p.communications = [
    {
      id: "common",
      sourceId: "n0",
      targetIds: ["n1", "n2", "n3"],
      additional: false,
      label: "Gemeinsame Führung",
      talkgroups: [
        { mode: "TMO", name: "DU_Fw" },
        { mode: "DMO", name: "307_F*" },
      ],
    },
  ];
  page.once("dialog", (d) => d.accept());
  await page.locator(".app-shell > input[type=file]").setInputFiles({
    name: "Rufgruppen.funkplan.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(p)),
  });
  await expect(page.locator(".react-flow__node")).toHaveCount(4);
  await page.locator(".tree-name").first().click();
  await page.locator(".connection-list-item").first().click();
  await page
    .getByRole("button", { name: "Rufgruppenkatalog", exact: true })
    .click();
  const search = page.getByRole("textbox", { name: "Bibliothek durchsuchen" });
  await search.fill("2303");
  const catalogCard = page.locator(".radio-card [data-radio-chip]");
  await expect(catalogCard).toHaveText("DU_Fw");
  await expect(catalogCard.locator("[data-radio-color]")).toHaveCount(4);
  const catalogSize = await page.locator(".radio-card").getAttribute("viewBox");
  await search.fill("4m 467");
  await expect(catalogCard).toHaveText("4m Kanal 467 G/U");
  await expect(page.locator(".radio-card")).toHaveAttribute(
    "viewBox",
    catalogSize!,
  );
  await search.fill("403_K*");
  await expect(catalogCard).toHaveText("403_K*");
  await expect(page.locator(".radio-card")).toHaveAttribute(
    "viewBox",
    catalogSize!,
  );
  await expect(page.locator(".talkgroup-select")).toHaveAttribute(
    "title",
    /Bevorrechtigte Nutzung/,
  );
  await page.locator(".talkgroup-select").click();
  await page
    .getByRole("button", { name: "Organisationsstruktur", exact: true })
    .click();

  await expect(page.locator(".communication-label")).toHaveCount(1);
  await expect(
    page.locator(".communication-label [data-radio-chip]"),
  ).toHaveCount(3);
  const placed = await snapshot(page),
    root = page.locator('.react-flow__node[data-id="n0"]'),
    child = page.locator('.react-flow__node[data-id="n1"]');
  const height = Number(
    await child.locator(".organization-graphic > svg").getAttribute("height"),
  );
  const geometry = await page
    .locator(".communication-label [data-radio-chip]")
    .evaluateAll((els) =>
      els.map((el) => {
        const box = el
          .querySelector<SVGGraphicsElement>("[data-radio-background]")!
          .getBBox();
        return {
          x: Number(
            el.querySelector("[data-radio-name] text")?.getAttribute("x"),
          ),
          y: Number(el.getAttribute("data-radio-center-y")),
          size: [box.width, box.height],
        };
      }),
    );
  expect(new Set(geometry.map((p) => p.x)).size).toBe(1);
  expect(new Set(geometry.map((p) => p.size.join("x"))).size).toBe(1);
  expect(geometry[0].y).toBeCloseTo(placed.positions.n1.y + height / 2);
  expect(geometry[0].y).toBeLessThan(geometry[1].y);
  await expect(root.locator("[data-information-table]")).toBeVisible();
  await expect(root.locator(".organization-graphic")).toContainText("Intern");
  await expect(root.locator(".organization-graphic")).not.toContainText(
    "Organisation",
  );
  await expect(
    page.locator('.communication-label [data-radio-color="#ff0000"]'),
  ).not.toHaveCount(0);
  await expect(
    page.locator('.communication-label [data-radio-color="#ffc000"]'),
  ).not.toHaveCount(0);
  const cards = page.locator(".communication-label [data-radio-chip]");
  const secondBranch = page.locator('.react-flow__node[data-id="n2"]');
  const secondHeight = Number(
    await secondBranch
      .locator(".organization-graphic > svg")
      .getAttribute("height"),
  );
  const lastCardBottom = await cards
    .last()
    .locator("[data-radio-background]")
    .evaluate((p) => {
      const box = (p as SVGGraphicsElement).getBBox();
      return box.y + box.height;
    });
  expect(lastCardBottom + 8).toBeLessThanOrEqual(
    placed.positions.n2.y + secondHeight / 2,
  );
  await expect(cards).toHaveText(["DU_Fw", "307_F*", "403_K*"]);
  await expect(
    cards.first().locator("[data-radio-background]"),
  ).toHaveAttribute("fill", "#a2afb9");
  await expect(cards.nth(1).locator("[data-radio-background]")).toHaveAttribute(
    "fill",
    "#d7d7d7",
  );
  await root.click({ button: "right" });
  for (const name of [
    "Unterelement nach unten hinzufügen",
    "Gleichgeordnetes Element",
    "Seitliches Element links",
    "Seitliches Element rechts",
  ])
    await expect(
      page
        .locator(".context-menu")
        .getByRole("button", { name, exact: true })
        .locator("svg"),
    ).toHaveCount(1);
  await page.locator(".react-flow__pane").click({ position: { x: 10, y: 10 } });
  await page
    .getByRole("button", { name: "Taktische Zeichen", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Eigene SVGs importieren", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Eigene Symbole", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Eigene SVGs importieren", exact: true }),
  ).toHaveCount(1);
  await page
    .getByRole("button", { name: "Rufgruppenkatalog", exact: true })
    .click();
  await page.getByLabel("Betriebsart", { exact: true }).selectOption("DMO");
  await page
    .getByRole("textbox", { name: "Bibliothek durchsuchen" })
    .fill("382");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "382_OV_2",
  );
  await page
    .getByRole("textbox", { name: "Bibliothek durchsuchen" })
    .fill("383");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "383_OV_3",
  );
  const coloredCards = page.getByRole("checkbox", {
    name: "Farbige Rufgruppenkarten",
  });
  const communicationModes = page.getByRole("checkbox", {
    name: "Betriebsart bei Rufgruppen anzeigen",
  });
  await expect(coloredCards).toBeChecked();
  await expect(communicationModes).not.toBeChecked();
  await coloredCards.uncheck();
  await communicationModes.check();
  await search.fill("403_K*");
  await expect(catalogCard).toHaveText("DMO · 403_K*");
  await expect(catalogCard.locator("[data-radio-background]")).toHaveAttribute(
    "fill",
    "white",
  );
  await expect(catalogCard.locator("[data-radio-color]")).toHaveCount(0);
  await expect(
    cards.locator('[data-radio-background][fill="white"]'),
  ).toHaveCount(3);
  await expect(cards.locator("[data-radio-color]")).toHaveCount(0);
  await expect(cards).toHaveText([
    "TMO · DU_Fw",
    "DMO · 307_F*",
    "DMO · 403_K*",
  ]);
  await expect(root.locator(".organization-graphic")).toContainText(
    "DMO · 307_F*",
  );
  await communicationModes.uncheck();
  await expect(catalogCard).toHaveText("403_K*");
  await expect(cards).toHaveText(["DU_Fw", "307_F*", "403_K*"]);
  await expect(root.locator(".organization-graphic")).not.toContainText(
    "DMO · 307_F*",
  );
  await communicationModes.check();
  await expect(
    page.getByRole("status").filter({ hasText: "Lokal gespeichert" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    cards.locator('[data-radio-background][fill="white"]'),
  ).toHaveCount(3);
  await expect(coloredCards).not.toBeChecked();
  await expect(communicationModes).toBeChecked();
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await expect(page.locator(".paper [data-radio-chip]")).toHaveText([
    "TMO · DU_Fw",
    "DMO · 307_F*",
    "DMO · 403_K*",
  ]);
  await expect(
    page.locator('.paper [data-radio-background][fill="white"]'),
  ).toHaveCount(3);
  await expect(page.locator(".paper [data-radio-color]")).toHaveCount(0);
  const header = await page.locator(".paper").evaluate((el) => {
    const image = el.querySelector("[data-header-logo]")! as SVGGraphicsElement,
      text = el.querySelector("[data-header-text]")! as SVGGraphicsElement,
      a = image.getBBox(),
      b = text.getBBox();
    return {
      logoCenter: a.y + a.height / 2,
      textCenter: b.y + b.height / 2,
      anchors: [...el.querySelectorAll("[data-header-metadata] text")].map(
        (t) => t.getAttribute("text-anchor"),
      ),
    };
  });
  expect(Math.abs(header.logoCenter - header.textCenter)).toBeLessThan(1);
  expect(header.anchors.every((a) => a === "end")).toBe(true);
  await page
    .locator(".paper")
    .screenshot({ path: testInfo.outputPath("erste-verzweigung-logo.png") });
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "PDF exportieren", exact: true })
    .click();
  await (await download).saveAs(testInfo.outputPath("rufgruppen-knoten.pdf"));
});

test("lokale Schreibvarianten bleiben bearbeitbar, erscheinen im Standardkatalog einmal und behalten Favoriten", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("status").filter({ hasText: "Lokal gespeichert" }),
  ).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("funkplan-bos");
      r.onsuccess = () => resolve(r.result);
      r.onerror = reject;
    });
    const prefs = (await new Promise<any>((resolve, reject) => {
      const r = db.transaction("state").objectStore("state").get("preferences");
      r.onsuccess = () => resolve(r.result);
      r.onerror = reject;
    })) || {
      favorites: [],
      entries: [],
      symbols: [],
      settings: {
        service: "",
        author: "",
        logo: "",
        paper: "A4",
        orientation: "landscape",
      },
    };
    prefs.entries.push({
      id: "own-du-fw",
      name: "DU_FW",
      mode: "TMO",
      quickDial: "2303",
      category: "Eigene Rufgruppen",
      region: "Duisburg",
      organization: "Feuerwehr",
      source: "Fiktiver Browsertest",
      note: "",
      own: true,
    });
    prefs.favorites.push("own-du-fw");
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction("state", "readwrite");
      t.objectStore("state").put(prefs, "preferences");
      t.oncomplete = () => resolve();
      t.onerror = reject;
    });
    db.close();
  });
  await page.reload();
  await page.getByRole("button", { name: "Rufgruppenkatalog öffnen" }).click();
  await page
    .getByRole("textbox", { name: "Bibliothek durchsuchen" })
    .fill("DU_FW");
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "DU_Fw",
  );
  await expect(page.locator(".favorite svg")).toHaveAttribute(
    "fill",
    "currentColor",
  );
  await page.getByLabel("Nur eigene Rufgruppen", { exact: true }).check();
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "DU_FW",
  );
  await expect(
    page.getByRole("button", { name: "DU_FW bearbeiten", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Rufgruppenfavoriten", exact: true })
    .click();
  await expect(page.locator(".talkgroup-select [data-radio-name]")).toHaveText(
    "DU_Fw",
  );
  await page
    .getByRole("button", { name: "Eigene Rufgruppe", exact: true })
    .click();
  await page.getByLabel("Rufgruppenname", { exact: true }).fill("DU_fw");
  await page
    .getByRole("button", { name: "Rufgruppe speichern", exact: true })
    .click();
  await expect(page.locator(".toast")).toContainText("bereits");
  await expect(
    page.getByRole("dialog", { name: "Eigene Rufgruppe", exact: true }),
  ).toBeVisible();
});
