import { textWidth } from "../domain/text";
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
  const hx = p.metadata.logo ? 35 : 12,
    metaX = Math.max(hx + 45, width * 0.58),
    metaWidth = width - 12 - metaX;
  const titles = wrapText(
    p.metadata.title,
    Math.max(14, Math.floor((metaX - hx - 8) / 2.45)),
  );
  const fields = [
    ["Version", p.metadata.revision || "—"],
    ["Bearbeitung", p.metadata.author || "—"],
    ["Stand", p.metadata.status || "—"],
    ["Geändert", date(p.metadata.modified)],
    ["Erstellt", date(p.metadata.created)],
  ];
  let y = 13;
  const rows = fields
    .filter(([, v]) => v)
    .map(([label, value]) => {
      const lines = wrapText(
        value,
        Math.max(10, Math.floor((metaWidth - 24) / 1.55)),
      );
      const row = { label, lines, y };
      y += Math.max(3.7, lines.length * 3.3 + 0.4);
      return row;
    });
  const valueWidth =
    Math.max(
      14,
      ...rows.flatMap((r) => r.lines.map((line) => textWidth(line, 2.7))),
    ) + 1;
  const textHeight =
    (p.metadata.location ? 17.92 : 10.8) + Math.max(0, titles.length - 1) * 5.5;
  const contentHeight = Math.max(y - 13, textHeight, p.metadata.logo ? 17 : 0);
  const centerY = 10 + contentHeight / 2;
  const serviceY = centerY - textHeight / 2 + 2.8;
  const titleY = serviceY + 7;
  return {
    hx,
    metaX,
    metaRight: width - 12,
    metaLabelX: Math.max(metaX + 12, width - 12 - valueWidth - 5),
    titles,
    rows,
    serviceY,
    titleY,
    locationY: titleY + Math.max(0, titles.length - 1) * 5.5 + 7.5,
    logoY: centerY - 8.5,
    bottom: 10 + contentHeight + 3,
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
const tx = (
  x: number,
  y: number,
  s: string,
  size = 3.2,
  bold = false,
  anchor = "start",
) =>
  `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}"${bold ? ' font-weight="bold"' : ""}>${esc(s)}</text>`;
export function renderPrint(p: Project, scene: Scene): PrintResult {
  const m = sheetMetrics(p, scene),
    { width: w, height: h, area, scale } = m,
    hh = header(p, w);
  let content = `<metadata>Grafikgrundlagen: Bundesamt für Bevölkerungsschutz und Katastrophenhilfe (BBK), BABZ, Taktische Zeichen im Bevölkerungsschutz. Quellen und Nutzungsbedingungen in FunkPlan BOS / Quellen &amp; Hilfe.</metadata><rect width="${w}" height="${h}" fill="white"/><g fill="#111" font-family="Arial,Helvetica,sans-serif">`;
  if (p.print.frame)
    content += `<rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="#111" stroke-width="0.35"/>`;
  if (p.metadata.logo)
    content += `<image data-header-logo="true" href="${esc(p.metadata.logo)}" x="12" y="${hh.logoY}" width="19" height="17" preserveAspectRatio="xMinYMid meet"/>`;
  content += '<g data-header-text="true">';
  content += tx(
    hh.hx,
    hh.serviceY,
    p.metadata.service || "Einheit / Dienststelle",
    3.5,
    true,
  );
  hh.titles.forEach((s, i) => {
    content += tx(hh.hx, hh.titleY + i * 5.5, s, 5, true);
  });
  if (p.metadata.location)
    content += tx(hh.hx, hh.locationY, p.metadata.location, 3.1);
  content += '</g><g data-header-metadata="true">';
  for (const row of hh.rows) {
    content += tx(hh.metaLabelX, row.y, row.label, 2.4, false, "end");
    row.lines.forEach((line, i) => {
      content += tx(hh.metaRight, row.y + i * 3.3, line, 2.7, false, "end");
    });
  }
  content += "</g>";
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
