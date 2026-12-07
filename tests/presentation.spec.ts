import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("zentrierte einzeilige Elemente, freie Innenrahmen und gemischte Baumdarstellung erscheinen auch im PDF", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator(".react-flow__node")).toHaveCount(13);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  const p = JSON.parse(
    await readFile((await (await download).path())!, "utf8"),
  );
  const base = structuredClone(p.nodes[1]);
  p.metadata.title = "Darstellungsprüfung";
  p.metadata.status = "Fiktive Musterplanung";
  p.nodes = [];
  p.hierarchy = [];
  p.communications = [];
  p.positions = {};
  function add(id: string, label: string, parent?: string, placement = "main") {
    const n = {
      ...structuredClone(base),
      id,
      label,
      number: "",
      shortName: "",
      callsign: "",
      fields: [],
      internalTalkgroups: [],
      childrenLayout: "horizontal",
    };
    p.nodes.push(n);
    if (parent)
      p.hierarchy.push({
        id: `h-${id}`,
        parentId: parent,
        childId: id,
        placement,
        order: p.hierarchy.length,
      });
    return n;
  }
  const root = add("root", "Einsatzleitung");
  root.childrenLayout = "vertical";
  root.shortName = "EL";
  root.callsign = "Florian Musterstadt ELW 1";
  root.strengthParts = { leaders: 0, groupLeaders: 1, crew: 8 };
  root.fields = [
    {
      id: "ap",
      label: "Ansprechpartner",
      value: "Frau Musterfrau, Abschnitt Nord",
      visible: true,
      contact: true,
    },
    {
      id: "tel",
      label: "Telefon",
      value: "MUSTER-TELEFONNUMMER",
      visible: true,
      contact: true,
    },
  ];
  add("staff", "Stabsstelle", "root", "left");
  add("bsr", "Bereitstellungsraum", "root", "right");
  const ea = add("ea1", "Untereinsatzabschnittsleitung", "root");
  ea.infoPlacement = "bottom";
  ea.shortName = "UEA 1";
  ea.callsign = "Florian Musterstadt 1";
  ea.strengthParts = { leaders: 0, groupLeaders: 1, crew: 8 };
  ea.childrenLayout = "vertical";
  add("staff1", "Fachberatung", "ea1", "left");
  add("vehicle", "Einsatzleitwagen", "ea1");
  add("group", "Gruppe", "ea1");
  add("ea2", "Brandbekämpfung", "root").shortName = "EA 2";
  add("ea3", "Wasserversorgung", "root").shortName = "EA 3";
  p.communications = [
    {
      id: "shared",
      sourceId: "root",
      targetIds: ["ea1", "ea2", "ea3"],
      talkgroups: [{ mode: "TMO", name: "MUSTER_FÜHRUNG" }],
      label: "Gemeinsame Führung",
      additional: false,
    },
  ];
  page.once("dialog", (d) => d.accept());
  await page.locator(".app-shell > input[type=file]").setInputFiles({
    name: "Darstellung.funkplan.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(p)),
  });
  await expect(page.locator(".react-flow__node")).toHaveCount(9);
  const geometry = await page
    .locator(".organization-graphic > svg")
    .evaluateAll((elements) =>
      elements.map((el) => {
        const svg = el as SVGSVGElement,
          w = svg.viewBox.baseVal.width,
          h = svg.viewBox.baseVal.height;
        const title = svg.querySelector(
            "[data-node-title] text",
          )! as SVGTextElement,
          b = title.getBBox();
        const caption = svg.querySelector(
          "[data-symbol-caption] text",
        ) as SVGTextElement | null;
        const symbol = svg.querySelector("g > svg");
        const text = [...svg.querySelectorAll("text")]
          .filter((t) => t.closest("svg") === svg)
          .map((t) => {
            const box = t.getBBox();
            return {
              text: t.textContent,
              x: box.x,
              y: box.y,
              right: box.x + box.width,
              bottom: box.y + box.height,
            };
          });
        const table = svg.querySelector(
          "[data-information-table]",
        ) as SVGRectElement | null;
        return {
          w,
          h,
          title: {
            x: b.x,
            width: b.width,
            lines: title.querySelectorAll("tspan").length,
            anchor: title.getAttribute("text-anchor"),
          },
          caption: caption
            ? {
                x: Number(caption.getAttribute("x")),
                symbolCenter:
                  Number(symbol?.getAttribute("x")) +
                  Number(symbol?.getAttribute("width")) / 2,
              }
            : null,
          text,
          table: table
            ? {
                x: table.x.baseVal.value,
                y: table.y.baseVal.value,
                right: table.x.baseVal.value + table.width.baseVal.value,
                bottom: table.y.baseVal.value + table.height.baseVal.value,
              }
            : null,
        };
      }),
    );
  for (const n of geometry) {
    expect(n.w).toBe(280);
    expect(n.title.lines).toBe(1);
    expect(n.title.anchor).toBe("middle");
    // Glyphenränder und Rundung variieren zwischen Arial und Linux-Ersatzschriften.
    expect(
      Math.abs(n.title.x + n.title.width / 2 - n.w / 2),
    ).toBeLessThanOrEqual(1);
    for (const text of n.text) {
      expect(text.x, text.text || "").toBeGreaterThanOrEqual(4);
      expect(text.right, text.text || "").toBeLessThanOrEqual(n.w - 4);
      expect(text.bottom, text.text || "").toBeLessThanOrEqual(n.h - 4);
    }
    if (n.caption) expect(n.caption.x).toBe(n.caption.symbolCenter);
    if (n.table) {
      expect(n.table.x).toBeGreaterThanOrEqual(8);
      expect(n.table.y).toBeGreaterThan(34);
      expect(n.table.right).toBeLessThanOrEqual(n.w - 8);
      expect(n.table.bottom).toBeLessThanOrEqual(n.h - 8);
    }
  }
  await page
    .getByRole("button", { name: "Gesamtansicht", exact: true })
    .click();
  await page.screenshot({
    path: testInfo.outputPath("vertikaler-baum.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await expect(page.locator(".paper [data-node-title] tspan")).toHaveCount(9);
  await expect(page.locator(".paper [data-symbol-caption]").first()).toHaveText(
    "EL",
  );
  await page
    .locator(".paper")
    .screenshot({ path: testInfo.outputPath("vertikaler-baum-druck.png") });
  const pdf = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "PDF exportieren", exact: true })
    .click();
  await (await pdf).saveAs(testInfo.outputPath("darstellung-A4.pdf"));
  await page.getByRole("button", { name: "Schließen", exact: true }).click();
  await page
    .locator(".tree-name strong", { hasText: /^Einsatzleitung$/ })
    .click();
  await page
    .getByLabel("Unterelemente anordnen", { exact: true })
    .selectOption("horizontal");
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await page
    .locator(".paper")
    .screenshot({ path: testInfo.outputPath("horizontaler-baum-druck.png") });
  expect(errors).toEqual([]);
});
