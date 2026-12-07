import type { Project } from "../domain/model";
import { wrapText, type Rect } from "../domain/layout";
import { escapeXml as esc } from "../lib/sanitize";
import { sceneContent, type Scene } from "./scene";
export const paperSizes = {
  A4: [210, 297],
  A3: [297, 420],
  A2: [420, 594],
  A1: [594, 841],
  A0: [841, 1189],
} as const;
export type PrintResult = {
  svg: string;
  width: number;
  height: number;
  scale: number;
  minFontMm: number;
  clipped: boolean;
  recommended: string;
};
const date = (raw: string) => {
  const d = new Date(raw);
  return isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" });
};
function header(p: Project, width: number) {
  const hx = p.metadata.logo ? 35 : 12;
  const titles = wrapText(
    p.metadata.title,
    Math.max(20, Math.floor((width - hx - 76) / 2.45)),
  );
  const locationY = 24 + titles.length * 5.5;
  const top = p.metadata.location ? locationY + 3 : locationY - 1;
  const columns = width >= 280 ? 6 : 3,
    cellWidth = (width - 24) / columns;
  const fields = [
    ["Version", p.metadata.revision],
    ["Bearbeitung", p.metadata.author || "—"],
    ["Stand", p.metadata.status || "—"],
    ["Geändert", date(p.metadata.modified)],
    ["Plannummer", p.metadata.planNumber || "—"],
    ["Erstellt", date(p.metadata.created)],
  ];
  const rows = [];
  for (let i = 0; i < fields.length; i += columns) {
    const cells = fields.slice(i, i + columns).map(([label, value]) => ({
      label,
      lines: wrapText(value, Math.max(10, Math.floor((cellWidth - 5) / 1.65))),
    }));
    rows.push({
      cells,
      height: 5 + Math.max(...cells.map((c) => c.lines.length)) * 3.5,
    });
  }
  return {
    hx,
    titles,
    locationY,
    top,
    cellWidth,
    rows,
    bottom: top + rows.reduce((a, r) => a + r.height, 0),
  };
}
function metricsFor(
  p: Project,
  scene: Scene,
  paper: Project["print"]["paper"],
) {
  const raw = paperSizes[paper],
    [width, height] =
      p.print.orientation === "landscape" ? [raw[1], raw[0]] : raw;
  const hh = header(p, width),
    area: Rect = {
      x: 12,
      y: hh.bottom + 5,
      width: width - 24,
      height: Math.max(1, height - hh.bottom - 17),
    };
  const fit = Math.min(
    area.width / (scene.bounds.width + 24),
    area.height / (scene.bounds.height + 24),
  );
  return { width, height, area, fit, hh };
}
export function sheetMetrics(p: Project, scene: Scene) {
  const m = metricsFor(p, scene, p.print.paper),
    scale = p.print.scaleMode === "fit" ? m.fit : p.print.scale * 0.264583;
  let recommended = "A0";
  for (const paper of ["A4", "A3", "A2", "A1", "A0"] as const)
    if (12 * metricsFor(p, scene, paper).fit >= 2.5) {
      recommended = paper;
      break;
    }
  return {
    width: m.width,
    height: m.height,
    area: m.area,
    scale,
    minFontMm: 12 * scale,
    clipped:
      scene.bounds.width * scale > m.area.width ||
      scene.bounds.height * scale > m.area.height,
    recommended,
  };
}
const tx = (x: number, y: number, s: string, size = 3.2, bold = false) =>
  `<text x="${x}" y="${y}" font-size="${size}"${bold ? ' font-weight="bold"' : ""}>${esc(s)}</text>`;
export function renderPrint(p: Project, scene: Scene): PrintResult {
  const m = sheetMetrics(p, scene),
    { width: w, height: h, area, scale } = m,
    hh = header(p, w);
  let content = `<metadata>Grafikgrundlagen: Bundesamt für Bevölkerungsschutz und Katastrophenhilfe (BBK), BABZ, Taktische Zeichen im Bevölkerungsschutz. Quellen und Nutzungsbedingungen in FunkPlan BOS / Quellen &amp; Hilfe.</metadata><rect width="${w}" height="${h}" fill="white"/><g fill="#111" font-family="Arial,Helvetica,sans-serif">`;
  if (p.print.frame)
    content += `<rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="#111" stroke-width="0.35"/>`;
  if (p.metadata.logo)
    content += `<image href="${esc(p.metadata.logo)}" x="12" y="11" width="19" height="17" preserveAspectRatio="xMidYMid meet"/>`;
  content += tx(
    hh.hx,
    15,
    p.metadata.service || "Einheit / Dienststelle",
    3.5,
    true,
  );
  hh.titles.forEach((s, i) => {
    content += tx(hh.hx, 22 + i * 5.5, s, 5, true);
  });
  content += tx(
    w - 76,
    15,
    p.view.mode === "organization"
      ? "Einsatzorganigramm"
      : p.metadata.purpose || "Funkskizze",
    3.5,
    true,
  );
  content += tx(
    w - 76,
    21,
    `${p.print.paper} · ${p.print.orientation === "landscape" ? "Querformat" : "Hochformat"} · Blatt 1/1`,
    2.7,
  );
  if (p.metadata.location)
    content += tx(hh.hx, hh.locationY, p.metadata.location, 3.1);
  let y = hh.top;
  for (const row of hh.rows) {
    row.cells.forEach((cell, i) => {
      const x = 12 + i * hh.cellWidth;
      content += tx(x + 1, y + 2.6, cell.label, 2.1);
      cell.lines.forEach((line, j) => {
        content += tx(x + 1, y + 6 + j * 3.5, line, 2.9);
      });
    });
    y += row.height;
  }
  content += `<path d="M8 ${hh.bottom + 1}H${w - 8}" stroke="#111" stroke-width="0.35"/>`;
  const sx =
    area.x +
    (area.width - scene.bounds.width * scale) / 2 -
    scene.bounds.x * scale;
  const sy =
    area.y +
    (area.height - scene.bounds.height * scale) / 2 -
    scene.bounds.y * scale;
  content += `<defs><clipPath id="drawing-area"><rect x="${area.x}" y="${area.y}" width="${area.width}" height="${area.height}"/></clipPath></defs><g clip-path="url(#drawing-area)"><g transform="translate(${sx} ${sy}) scale(${scale})">${sceneContent(scene)}</g></g></g>`;
  return {
    ...m,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">${content}</svg>`,
  };
}
export function renderDrawing(scene: Scene, transparent = false): string {
  const b = scene.bounds;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x - 20} ${b.y - 20} ${b.width + 40} ${b.height + 40}" width="${b.width + 40}" height="${b.height + 40}">${transparent ? "" : `<rect x="${b.x - 20}" y="${b.y - 20}" width="${b.width + 40}" height="${b.height + 40}" fill="white"/>`}${sceneContent(scene)}</svg>`;
}
