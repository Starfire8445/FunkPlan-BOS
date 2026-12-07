import {
  type CommunicationGroup,
  type OrganizationNode,
  type Project,
  type SymbolDefinition,
} from "../domain/model";
import {
  autoLayout,
  bounds,
  nodeSize,
  titleOf,
  visibleRows,
  wrapText,
  type Rect,
} from "../domain/layout";
import { escapeXml as esc } from "../lib/sanitize";

export type Point = { x: number; y: number };
export type SceneNode = Rect & { id: string; svg: string };
export type SceneRoute = {
  id: string;
  source: string;
  targets: string[];
  paths: Point[][];
  label?: {
    x: number;
    y: number;
    width: number;
    height: number;
    lines: string[];
  };
  additional: boolean;
  communication: boolean;
};
export type Scene = { nodes: SceneNode[]; routes: SceneRoute[]; bounds: Rect };
export const pathD = (points: Point[]) =>
  points.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");
function svgText(
  lines: string[],
  x: number,
  y: number,
  size = 14,
  weight = "normal",
  anchor = "start",
  lineH = 18,
) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? lineH : 0}">${esc(l)}</tspan>`).join("")}</text>`;
}
function nestedSymbol(
  svg: string,
  x: number,
  y: number,
  width: number,
  height: number,
  prefix: string,
): string {
  const view = /viewBox=["']([^"']+)["']/.exec(svg)?.[1] || "0 0 100 100";
  let body = svg
    .replace(/^[\s\S]*?<svg\b[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "");
  body = body
    .replace(/\bid="([^"]+)"/g, (_, id: string) => `id="${esc(prefix + id)}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#${prefix + id})`)
    .replace(
      /(href=")#([^"]+)/g,
      (_, a: string, id: string) => `${a}#${prefix + id}`,
    );
  return `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${view}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
}
export function nodeGraphic(
  n: OrganizationNode,
  p: Project,
  symbols: Map<string, SymbolDefinition>,
): string {
  const { width, height } = nodeSize(n, p);
  const title = wrapText(titleOf(n), 34),
    titleH = title.length * 19 + 14;
  const rows = visibleRows(n, p);
  const side = n.infoPlacement === "right";
  let svg = `<rect width="${width}" height="${height}" fill="white"/>`;
  svg += `<rect x="0.5" y="0.5" width="${width - 1}" height="${titleH - 1}" fill="#f1f3f5" stroke="#344050" stroke-width="1"/>`;
  svg += svgText(title, 10, 23, 16, "600", "start", 19);
  const symbol = symbols.get(n.symbolId);
  if (symbol)
    svg += nestedSymbol(
      symbol.svg,
      side ? 6 : (width - 82) / 2,
      titleH + 3,
      82,
      78,
      n.id + "-",
    );
  else
    svg +=
      `<rect x="15" y="${titleH + 12}" width="64" height="50" fill="none" stroke="#7c8795" stroke-dasharray="3 3"/>` +
      svgText(
        ["Zeichen", "fehlt"],
        47,
        titleH + 32,
        12,
        "normal",
        "middle",
        15,
      );
  let y = titleH + (side ? 0 : 84),
    x = side ? 98 : 0,
    tw = side ? width - 98 : width;
  for (const row of rows) {
    const labels = wrapText(row.label, 14),
      values = wrapText(
        row.value || (n.keepEmptyFields ? "________________" : ""),
        side ? 16 : 30,
      );
    const rh = Math.max(labels.length, values.length) * 16 + 8;
    svg += `<rect x="${x}" y="${y}" width="${tw}" height="${rh}" fill="white" stroke="#637080" stroke-width="0.65"/>`;
    svg += svgText(labels, x + 5, y + 17, 12, "600", "start", 16);
    svg += svgText(values, x + 90, y + 17, 12, "normal", "start", 16);
    y += rh;
  }
  y = titleH + (side ? Math.max(82, y - titleH) : y - titleH);
  const detailText = [n.shortName, n.tacticalText].filter(Boolean).join(" · ");
  if (detailText) {
    svg += svgText(
      wrapText(detailText, 34),
      8,
      y + 16,
      13,
      "normal",
      "start",
      16,
    );
    y += wrapText(detailText, 34).length * 16 + 5;
  }
  if (
    p.view.showTalkgroups &&
    p.view.mode === "radio" &&
    n.internalTalkgroups.length
  ) {
    svg += svgText(["Intern:"], 8, y + 18, 12, "600");
    svg += svgText(
      n.internalTalkgroups.map((t) => `${t.mode} · ${t.name}`),
      56,
      y + 18,
      12,
      "normal",
      "start",
      18,
    );
  }
  return svg;
}
const cx = (r: Rect) => r.x + r.width / 2;
const cy = (r: Rect) => r.y + r.height / 2;
export function groupRoute(
  c: CommunicationGroup,
  rects: Map<string, Rect>,
  p: Project,
  lane = 0,
): SceneRoute {
  const a = rects.get(c.sourceId)!;
  const targets = c.targetIds.map((id) => rects.get(id)!).filter(Boolean);
  const route: SceneRoute = {
    id: c.id,
    source: c.sourceId,
    targets: c.targetIds,
    paths: [],
    additional: c.additional,
    communication: true,
  };
  let labelX = cx(a),
    labelY = a.y + a.height + 60;
  const parent = p.nodes.find((n) => n.id === c.sourceId)!;
  const allBelow = targets.every((b) => b.y >= a.y + a.height + 12);
  if (c.additional) {
    const outer =
      Math.max(...[...rects.values()].map((r) => r.x + r.width)) +
      170 +
      lane * 40;
    const anchor = { x: a.x + a.width, y: cy(a) };
    route.paths.push([anchor, { x: outer, y: anchor.y }]);
    for (const b of targets)
      route.paths.push([
        { x: outer, y: anchor.y },
        { x: outer, y: cy(b) },
        { x: b.x + b.width, y: cy(b) },
      ]);
    labelX = outer;
    labelY = (anchor.y + cy(targets[0])) / 2;
  } else if (allBelow && parent.childrenLayout === "vertical") {
    const spine = Math.min(...targets.map((t) => t.x)) - 40;
    const y = a.y + a.height + 58;
    route.paths.push([
      { x: cx(a), y: a.y + a.height },
      { x: cx(a), y },
      { x: spine, y },
      { x: spine, y: Math.max(...targets.map(cy)) },
    ]);
    for (const b of targets)
      route.paths.push([
        { x: spine, y: cy(b) },
        { x: b.x, y: cy(b) },
      ]);
    labelX = cx(a);
    labelY = y;
  } else if (allBelow) {
    const busY = Math.min(...targets.map((b) => b.y)) - 64 - lane * 8;
    route.paths.push([
      { x: cx(a), y: a.y + a.height },
      { x: cx(a), y: busY },
    ]);
    const xs = [cx(a), ...targets.map(cx)];
    if (targets.length > 1 || cx(a) !== cx(targets[0]))
      route.paths.push([
        { x: Math.min(...xs), y: busY },
        { x: Math.max(...xs), y: busY },
      ]);
    for (const b of targets)
      route.paths.push([
        { x: cx(b), y: busY },
        { x: cx(b), y: b.y },
      ]);
    labelX = targets.length > 1 ? cx(a) : cx(targets[0]);
    labelY = busY;
  } else {
    for (const b of targets) {
      const right = cx(b) > cx(a);
      const sx = right ? a.x + a.width : a.x,
        tx = right ? b.x : b.x + b.width;
      const mid = (sx + tx) / 2;
      route.paths.push([
        { x: sx, y: cy(a) },
        { x: mid, y: cy(a) },
        { x: mid, y: cy(b) },
        { x: tx, y: cy(b) },
      ]);
      labelX = mid;
      labelY = cy(a);
    }
  }
  if (p.view.showTalkgroups && p.view.mode === "radio" && c.talkgroups.length) {
    const lines = c.talkgroups.flatMap((t) =>
      wrapText(`${t.mode} · ${t.name}`, 31),
    );
    const width = Math.max(
      170,
      Math.min(290, Math.max(...lines.map((l) => l.length)) * 7.5 + 32),
    );
    route.label = {
      x: labelX,
      y: labelY,
      width,
      height: Math.max(32, lines.length * 18 + 12),
      lines,
    };
  }
  return route;
}
export function buildScene(p: Project, symbols: SymbolDefinition[]): Scene {
  const fallback = p.nodes.some((n) => !p.positions[n.id]) ? autoLayout(p) : {};
  const symbolMap = new Map(symbols.map((s) => [s.id, s]));
  const nodes: SceneNode[] = p.nodes.map((n) => ({
    id: n.id,
    ...nodeSize(n, p),
    ...(p.positions[n.id] || fallback[n.id] || { x: 0, y: 0 }),
    svg: nodeGraphic(n, p, symbolMap),
  }));
  const rects = new Map(nodes.map((n) => [n.id, n]));
  const visibleComms = p.communications.filter(
    (c) => !c.additional || (p.view.showAdditional && p.view.mode === "radio"),
  );
  const routes = visibleComms.map((c, i) =>
    groupRoute(c, rects, p, c.additional ? i % 4 : 0),
  );
  for (const r of p.hierarchy) {
    if (
      visibleComms.some(
        (c) =>
          !c.additional &&
          c.sourceId === r.parentId &&
          c.targetIds.includes(r.childId),
      )
    )
      continue;
    const route = groupRoute(
      {
        id: "h-" + r.id,
        sourceId: r.parentId,
        targetIds: [r.childId],
        talkgroups: [],
        label: "",
        additional: false,
      },
      rects,
      p,
    );
    route.communication = false;
    routes.push(route);
  }
  const extras: Rect[] = routes.flatMap((r) => [
    ...r.paths.flatMap((points) =>
      points.map((pt) => ({ ...pt, width: 0, height: 0 })),
    ),
    ...(r.label
      ? [
          {
            x: r.label.x - r.label.width / 2,
            y: r.label.y - r.label.height / 2,
            width: r.label.width,
            height: r.label.height,
          },
        ]
      : []),
  ]);
  return { nodes, routes, bounds: bounds([...nodes, ...extras]) };
}
export function labelGraphic(label: NonNullable<SceneRoute["label"]>): string {
  const { x, y, width: w, height: h, lines } = label;
  const x0 = x - w / 2,
    y0 = y - h / 2;
  return (
    `<polygon points="${x0},${y} ${x0 + 15},${y0} ${x0 + w - 15},${y0} ${x0 + w},${y} ${x0 + w - 15},${y0 + h} ${x0 + 15},${y0 + h}" fill="white" stroke="#26313e" stroke-width="1.5"/>` +
    svgText(
      lines,
      x,
      y - (lines.length - 1) * 9 + 4,
      13,
      "normal",
      "middle",
      18,
    )
  );
}
export function sceneContent(scene: Scene): string {
  return (
    `<g font-family="Arial, Helvetica, sans-serif" fill="#161d25">` +
    scene.routes
      .map(
        (r) =>
          `<g fill="none" stroke="#26313e" stroke-width="1.5" ${r.additional ? 'stroke-dasharray="7 5"' : ""}>${r.paths.map((points) => `<path d="${pathD(points)}"/>`).join("")}</g>`,
      )
      .join("") +
    scene.nodes
      .map((n) => `<g transform="translate(${n.x} ${n.y})">${n.svg}</g>`)
      .join("") +
    scene.routes.map((r) => (r.label ? labelGraphic(r.label) : "")).join("") +
    "</g>"
  );
}
