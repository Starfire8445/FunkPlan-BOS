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
export function sheetMetrics(p: Project, scene: Scene) {
  const raw = paperSizes[p.print.paper];
  const [width, height] =
    p.print.orientation === "landscape" ? [raw[1], raw[0]] : raw;
  const area: Rect = { x: 12, y: 33, width: width - 24, height: height - 79 };
  const fit = Math.min(
    area.width / (scene.bounds.width + 30),
    area.height / (scene.bounds.height + 30),
  );
  const scale = p.print.scaleMode === "fit" ? fit : p.print.scale * 0.264583;
  const minFontMm = 12 * scale;
  const clipped =
    scene.bounds.width * scale > area.width ||
    scene.bounds.height * scale > area.height;
  let recommended = "A0";
  for (const name of ["A4", "A3", "A2", "A1", "A0"] as const) {
    const [w, h] = paperSizes[name];
    const a = p.print.orientation === "landscape" ? [h, w] : [w, h];
    const s = Math.min(
      (a[0] - 24) / (scene.bounds.width + 30),
      (a[1] - 79) / (scene.bounds.height + 30),
    );
    if (12 * s >= 2.5) {
      recommended = name;
      break;
    }
  }
  return { width, height, area, scale, minFontMm, clipped, recommended };
}
const tx = (x: number, y: number, s: string, size = 3.2, bold = false) =>
  `<text x="${x}" y="${y}" font-size="${size}"${bold ? ' font-weight="bold"' : ""}>${esc(s)}</text>`;
export function renderPrint(p: Project, scene: Scene): PrintResult {
  const m = sheetMetrics(p, scene);
  const { width: w, height: h, area, scale } = m;
  let content = `<rect width="${w}" height="${h}" fill="white"/><g fill="#111" font-family="Arial, Helvetica, sans-serif">`;
  if (p.print.frame)
    content += `<rect x="8" y="8" width="${w - 16}" height="${h - 16}" fill="none" stroke="#111" stroke-width="0.35"/>`;
  if (p.metadata.logo)
    content += `<image href="${esc(p.metadata.logo)}" x="12" y="11" width="19" height="15" preserveAspectRatio="xMidYMid meet"/>`;
  const hx = p.metadata.logo ? 35 : 12;
  content +=
    tx(hx, 15, p.metadata.service || "FunkPlan BOS", 3.5, true) +
    tx(hx, 23, p.metadata.title, 5, true);
  content +=
    tx(
      w - 76,
      15,
      p.view.mode === "organization"
        ? "Einsatzorganigramm"
        : p.metadata.purpose || "Funkskizze",
      3.6,
      true,
    ) + tx(w - 76, 23, p.metadata.status, 3.2);
  content += `<path d="M8 29H${w - 8}" stroke="#111" stroke-width="0.35"/>`;
  const sx =
    area.x +
    (area.width - scene.bounds.width * scale) / 2 -
    scene.bounds.x * scale;
  const sy =
    area.y +
    (area.height - scene.bounds.height * scale) / 2 -
    scene.bounds.y * scale;
  content += `<defs><clipPath id="drawing-area"><rect x="${area.x}" y="${area.y}" width="${area.width}" height="${area.height}"/></clipPath></defs><g clip-path="url(#drawing-area)"><g transform="translate(${sx} ${sy}) scale(${scale})">${sceneContent(scene)}</g></g>`;
  const by = h - 42,
    bx = w - 164;
  content += `<path d="M8 ${by}H${w - 8}" stroke="#111" stroke-width="0.35"/>`;
  if (p.print.legend && p.view.showLegend) {
    const used = [
      ...new Set(
        p.communications
          .flatMap((c) => c.talkgroups.map((t) => t.mode))
          .concat(
            p.nodes.flatMap((n) => n.internalTalkgroups.map((t) => t.mode)),
          ),
      ),
    ];
    const definitions: Record<string, string> = {
      TMO: "Netzbetrieb",
      DMO: "Direktbetrieb",
      TMOa: "Autarker Netzbetrieb",
      Telefon: "Telefon",
      Mobiltelefon: "Mobiltelefon",
      Analogfunk: "Analogfunk",
      Sonstige: "Sonstige Verbindung",
    };
    content += tx(12, by + 5, "LEGENDE", 2.8, true);
    const legLines = wrapText(
      used.map((mode) => mode + ": " + definitions[mode]).join(" · "),
      Math.max(20, Math.floor((bx - 22) / 1.55)),
    );
    legLines.forEach((s, i) => {
      content += tx(12, by + 10 + i * 4, s, 2.6);
    });
    content += tx(
      12,
      h - 15,
      "Zeichen: BBK/BABZ · überarbeitete Empfehlung",
      2.4,
    );
    content += tx(
      12,
      h - 11,
      "Durchgezogen: Führung/Kommunikation · gestrichelt: zusätzliche Kommunikation",
      2.1,
    );
  }
  content += `<rect x="${bx}" y="${by}" width="156" height="34" fill="white" stroke="#111" stroke-width="0.3"/>`;
  const fields = [
    ["Plan", p.metadata.planNumber || "—", "Version", p.metadata.revision],
    ["Ort / Objekt", p.metadata.location, "Stand", p.metadata.status],
    ["Dienststelle", p.metadata.service, "Bearbeiter", p.metadata.author],
    [
      "Erstellt",
      date(p.metadata.created),
      "Geändert",
      date(p.metadata.modified),
    ],
    [
      "Format",
      `${p.print.paper} · ${p.print.orientation === "landscape" ? "quer" : "hoch"}`,
      "Blatt",
      "1 / 1",
    ],
  ];
  fields.forEach((row, i) => {
    const y = by + i * 6.8;
    content += `<path d="M${bx} ${y}H${w - 8}" stroke="#111" stroke-width="0.2"/>`;
    [0, 1].forEach((col) => {
      const x = bx + col * 78;
      content +=
        tx(x + 2, y + 2.4, row[col * 2], 1.9) +
        tx(x + 2, y + 5.4, row[col * 2 + 1].slice(0, 51), 2.7);
    });
  });
  content += "</g>";
  return {
    ...m,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">${content}</svg>`,
  };
}
function date(raw: string) {
  const d = new Date(raw);
  return isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" });
}
export function renderDrawing(scene: Scene, transparent = false): string {
  const b = scene.bounds;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x - 20} ${b.y - 20} ${b.width + 40} ${b.height + 40}" width="${b.width + 40}" height="${b.height + 40}">${transparent ? "" : `<rect x="${b.x - 20}" y="${b.y - 20}" width="${b.width + 40}" height="${b.height + 40}" fill="white"/>`}${sceneContent(scene)}</svg>`;
}
