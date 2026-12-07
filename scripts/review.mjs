import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
const root = path.resolve(import.meta.dirname, ".."),
  out = path.join(root, "review");
await fs.mkdir(out, { recursive: true });
const server = spawn(
  "npm",
  ["run", "preview", "--", "--port", "4175", "--strictPort"],
  { cwd: root, stdio: "ignore" },
);
let browser;
try {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch("http://127.0.0.1:4175");
      if (r.ok) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({
    viewport: { width: 1680, height: 1050 },
  });
  await page.goto("http://127.0.0.1:4175");
  await page.locator(".react-flow__node").last().waitFor();
  await page
    .getByRole("status")
    .filter({ hasText: "Lokal gespeichert" })
    .waitFor();
  const initial = page.waitForEvent("download");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await (
    await initial
  ).saveAs(path.join(out, "FunkPlan-BOS-Muster.funkplan.json"));
  await page
    .getByRole("button", { name: "Gesamtansicht", exact: true })
    .click();
  await page.evaluate(async () => {
    const el = document.querySelector(".react-flow__viewport");
    let previous = "",
      same = 0;
    while (same < 6) {
      await new Promise(requestAnimationFrame);
      const current = el?.getAttribute("style") || "";
      same = current === previous ? same + 1 : 0;
      previous = current;
    }
  });
  await page.screenshot({
    path: path.join(out, "FunkPlan-BOS-Editor.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Druckvorschau", exact: true })
    .click();
  await page.getByLabel("Papierformat", { exact: true }).selectOption("A1");
  const pdf = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "PDF exportieren", exact: true })
    .click();
  await (await pdf).saveAs(path.join(out, "FunkPlan-BOS-Muster-A1.pdf"));
  await page.screenshot({
    path: path.join(out, "FunkPlan-BOS-Druckvorschau.png"),
    fullPage: true,
  });
  console.log("Review-Artefakte erstellt in " + out);
} finally {
  await browser?.close();
  server.kill("SIGTERM");
}
