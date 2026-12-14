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
  nodeMetrics,
  wrapText,
  type Rect,
} from "../domain/layout";
import {
  RADIO_CARD_PAD,
  RADIO_CARD_TITLE_SIZE,
  RADIO_CARD_DETAIL_SIZE,
  RADIO_CARD_LINE_HEIGHT,
  RADIO_CARD_BADGE_HEIGHT,
  RADIO_CARD_FOOTER_MARGIN,
  radioLabelMetrics,
  radioLayout,
  RADIO_GAP,
  type RadioChip,
} from "../domain/radio-display";
import { withWaypoint } from "./manual-routing";
import { childrenOf, descendants } from "../domain/model";
import { organizations } from "../domain/symbol-builder";
import { escapeXml as esc } from "../lib/sanitize";
import {
  crossesRect,
  labelPosition,
  orthogonalRoute,
  rectIntersects,
  simplifyPath,
} from "./routing";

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
    chips?: RadioChip[];
    layout?: "horizontal" | "vertical";
  };
  additional: boolean;
  communication: boolean;
  handle?: Point;
};
export type SceneArea = Rect & {
  id: string;
  name: string;
  color: string;
  title: string[];
};
export type Scene = {
  nodes: SceneNode[];
  routes: SceneRoute[];
  areas: SceneArea[];
  bounds: Rect;
};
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
  const m = nodeMetrics(n, p),
    { width, height, titleHeight: titleH } = m;
  let svg = `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="white" stroke="#344050" stroke-width="0.9"/>`;
  svg += `<rect x="1" y="1" width="${width - 2}" height="${titleH - 1}" fill="#f1f3f5" stroke="none"/><path d="M0.5 ${titleH}H${width - 0.5}" stroke="#344050" stroke-width="0.9"/>`;
  svg += `<g data-node-title="true">${svgText(m.title, width / 2, 23, m.titleFontSize, "bold", "middle", 19)}</g>`;
  const symbol = symbols.get(n.symbolId),
    symbolX = m.symbolX;
  if (symbol) {
    const org = n.organization.toLowerCase();
    const color =
      org.includes("thw") || org.includes("technisches hilfswerk")
        ? organizations.THW
        : org.includes("polizei")
          ? organizations.Polizei
          : org.includes("bundeswehr")
            ? organizations.Bundeswehr
            : org.includes("feuerwehr")
              ? organizations.Feuerwehr
              : organizations.Hilfsorganisation;
    const graphic = /^preset-(vehicle|staffel|group|platoon|troop)$/.test(
      n.symbolId,
    )
      ? symbol.svg.replace(/fill="#fa1919"/g, `fill="${color}"`)
      : symbol.svg;
    svg += nestedSymbol(graphic, symbolX, m.symbolY, 82, 78, n.id + "-");
  } else
    svg +=
      `<rect x="${symbolX + 9}" y="${m.symbolY + 8}" width="64" height="50" fill="none" stroke="#7c8795" stroke-dasharray="3 3"/>` +
      svgText(
        ["Zeichen", "fehlt"],
        symbolX + 41,
        m.symbolY + 28,
        12,
        "normal",
        "middle",
        15,
      );
  if (m.caption.length)
    svg += `<g data-symbol-caption="true">${svgText(m.caption, symbolX + 41, m.captionY, 12, "normal", "middle", 16)}</g>`;
  let y = m.tableY,
    x = m.tableX,
    tw = m.tableWidth;
  if (m.table.length)
    svg += `<rect data-information-table="true" x="${x}" y="${y}" width="${tw}" height="${m.tableHeight}" fill="white" stroke="#637080" stroke-width="0.65"/>`;
  for (const row of m.table) {
    const rh = row.rowHeight;
    const valueX = x + row.valueOffsetX,
      valueY = y + row.valueOffsetY;
    if (y > m.tableY)
      svg += `<path d="M${x} ${y}H${x + tw}" stroke="#637080" stroke-width="0.65"/>`;
    svg += svgText(row.labels, x + 5, y + 17, 12, "bold", "start", 16);
    svg += svgText(row.values, valueX, valueY, 12, "normal", "start", 16);
    if (row.underlineTotal) {
      const last = row.values.at(-1) || "",
        slash = last.lastIndexOf("/"),
        total = last.slice(slash + 1);
      if (/^\d+$/.test(total)) {
        const prefix = last.slice(0, slash + 1),
          advance = [...prefix].reduce(
            (sum, c) => sum + (c === "/" ? 3.34 : 6.67),
            0,
          );
        const xx = valueX + advance,
          yy = valueY + 3 + (row.values.length - 1) * 16;
        svg += `<line data-strength-total="true" x1="${xx}" y1="${yy}" x2="${xx + total.length * 6.67}" y2="${yy}" stroke="#111" stroke-width="0.8"/>`;
      }
    }
    y += rh;
  }
  if (m.detail.length) {
    svg += svgText(m.detail, width / 2, m.detailY, 13, "normal", "middle", 16);
  }
  return svg;
}

const cx = (r: Rect) => r.x + r.width / 2;
const cy = (r: Rect) => r.y + r.height / 2;
export function groupRoute(
  c: CommunicationGroup,
  rects: Map<string, Rect>,
  p: Project,
  labelObstacles: Rect[] = [],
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
  const allRects = [...rects.values()];
  const labelRects = [...allRects, ...labelObstacles];
  const metrics =
    p.view.showTalkgroups && p.view.mode === "radio"
      ? radioLabelMetrics(c.talkgroups, p, radioLayout(p, c))
      : undefined;
  const labelSize = metrics?.chips.length ? metrics : undefined;
  const lines = labelSize?.lines || [];
  let preferred: Point | undefined;
  const parent = p.nodes.find((n) => n.id === c.sourceId)!;
  const mainIds = childrenOf(p, c.sourceId)
    .filter((r) => r.placement === "main")
    .map((r) => r.childId);
  const main = mainIds.map((id) => rects.get(id)!).filter(Boolean);
  const allMain =
    targets.length > 0 && c.targetIds.every((id) => mainIds.includes(id));
  const below =
    targets.every((b) => b.y >= a.y + a.height + 12) &&
    main.every((b) => b.y >= a.y + a.height + 12);
  const source = { x: cx(a), y: a.y + a.height };
  const subtreeTop = (ids: string[]) =>
    Math.min(
      ...ids
        .flatMap((id) => descendants(p, id))
        .map((id) => rects.get(id)?.y ?? Infinity),
    );
  const clear = (path: Point[], except: Rect[]) =>
    !path.some(
      (pt, i) =>
        i > 0 &&
        allRects.some(
          (r) => !except.includes(r) && crossesRect(path[i - 1], pt, r, 2),
        ),
    );
  if (
    !c.additional &&
    allMain &&
    below &&
    parent.childrenLayout === "vertical" &&
    targets.every((b) => b.x > cx(a) + 4)
  ) {
    // Die ganze Geschwisterreihe verwendet dieselbe senkrechte Stammleitung.
    const spine = cx(a);
    const junctions: number[] = [];
    for (const b of targets) {
      let branch = [
        { x: spine, y: cy(b) },
        { x: b.x, y: cy(b) },
      ];
      if (!clear(branch, [b])) {
        const id = c.targetIds[targets.indexOf(b)];
        const top = subtreeTop([id]) - 16;
        branch = [
          { x: spine, y: top },
          { x: cx(b), y: top },
          { x: cx(b), y: b.y },
        ];
        if (!clear(branch, [b])) {
          route.paths.push(orthogonalRoute(a, b, labelRects, labelSize));
          continue;
        }
      }
      junctions.push(branch[0].y);
      route.paths.push(branch);
    }
    const shared = mainIds.every((id) => c.targetIds.includes(id));
    preferred = shared
      ? { x: spine, y: Math.min(...junctions) }
      : labelSize
        ? labelPosition(route.paths, labelSize, labelRects)
        : undefined;
    if (junctions.length)
      route.paths.unshift([source, { x: spine, y: Math.max(...junctions) }]);
  } else if (!c.additional && allMain && below) {
    const firstY = subtreeTop(mainIds);
    const busY = (source.y + firstY) / 2;
    if (targets.length === 1) {
      const b = targets[0];
      route.paths.push([
        source,
        { x: source.x, y: busY },
        { x: cx(b), y: busY },
        { x: cx(b), y: b.y },
      ]);
    } else {
      route.paths.push([source, { x: source.x, y: busY }]);
      const xs = [source.x, ...targets.map(cx)];
      route.paths.push([
        { x: Math.min(...xs), y: busY },
        { x: Math.max(...xs), y: busY },
      ]);
      for (const b of targets)
        route.paths.push([
          { x: cx(b), y: busY },
          { x: cx(b), y: b.y },
        ]);
    }
    preferred = {
      x: targets.length === 1 ? cx(targets[0]) : source.x,
      y: busY,
    };
  } else {
    for (const b of targets)
      route.paths.push(orthogonalRoute(a, b, labelRects, labelSize));
  }
  route.paths = route.paths.map(simplifyPath).filter((path) => path.length > 1);
  if (labelSize) {
    const offsetY =
      labelSize.layout === "vertical"
        ? (labelSize.height - labelSize.chips[0].height) / 2
        : 0;
    const fits = (pt: Point) =>
      route.paths.some((path) =>
        path.some(
          (b, i) =>
            i > 0 &&
            ((path[i - 1].x === b.x &&
              pt.x === b.x &&
              pt.y >= Math.min(path[i - 1].y, b.y) &&
              pt.y <= Math.max(path[i - 1].y, b.y)) ||
              (path[i - 1].y === b.y &&
                pt.y === b.y &&
                pt.x >= Math.min(path[i - 1].x, b.x) &&
                pt.x <= Math.max(path[i - 1].x, b.x))),
        ),
      ) &&
      !labelRects.some((r) =>
        rectIntersects(
          {
            x: pt.x - labelSize.width / 2 - 3,
            y: pt.y + offsetY - labelSize.height / 2 - 3,
            width: labelSize.width + 6,
            height: labelSize.height + 6,
          },
          r,
        ),
      );
    const position =
      preferred && fits(preferred)
        ? { ...preferred, y: preferred.y + offsetY }
        : labelPosition(route.paths, labelSize, labelRects);
    if (position) route.label = { ...position, ...labelSize, lines };
    else {
      // Auch bei von Hand verschobenen Elementen bleibt das Rufgruppenfeld lesbar.
      route.paths = targets.map((b) =>
        orthogonalRoute(a, b, labelRects, labelSize),
      );
      const free = labelPosition(route.paths, labelSize, labelRects);
      if (free) route.label = { ...free, ...labelSize, lines };
    }
  }
  if (c.waypoint) {
    route.label = labelSize
      ? { ...c.waypoint, ...labelSize, lines }
      : undefined;
    return withWaypoint(
      route,
      c.waypoint,
      [...rects.entries()].map(([id, r]) => ({ ...r, id, svg: "" })),
      labelObstacles,
    );
  }
  route.handle = route.label
    ? { x: route.label.x, y: route.label.y }
    : labelPosition(route.paths, { width: 12, height: 12 }, allRects) ||
      route.paths[0]?.[0];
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
  const routes: SceneRoute[] = [];
  const labels: Rect[] = [];
  for (const c of visibleComms) {
    const route = groupRoute(c, rects, p, labels);
    routes.push(route);
    if (route.label) {
      const l = route.label;
      labels.push({
        x: l.x - l.width / 2 - 4,
        y: l.y - l.height / 2 - 4,
        width: l.width + 8,
        height: l.height + 8,
      });
    }
  }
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
  const areas: SceneArea[] = p.areas.flatMap((area) => {
    const members = nodes.filter((n) => area.nodeIds.includes(n.id));
    if (!members.length) return [];
    const b = bounds(members),
      title = wrapText(area.name, Math.max(12, Math.floor(b.width / 8))),
      top = 18 + title.length * 18;
    let y = b.y - top + 6;
    // Der obere Gruppenrand bleibt knapp unter einer nahe gelegenen Querleitung.
    for (const route of routes)
      for (const path of route.paths)
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1],
            z = path[i];
          if (
            a.y === z.y &&
            Math.abs(y - a.y) < 3.5 &&
            Math.max(a.x, z.x) >= b.x - 18 &&
            Math.min(a.x, z.x) <= b.x + b.width + 18
          )
            y = Math.min(b.y - top + 9, Math.max(y, a.y + 3));
        }
    return [
      {
        ...b,
        id: area.id,
        name: area.name,
        color: area.color,
        title,
        x: b.x - 18,
        y,
        width: b.width + 36,
        height: b.height + b.y - y + 18,
      },
    ];
  });
  return {
    nodes,
    routes,
    areas,
    bounds: bounds([...nodes, ...extras, ...areas]),
  };
}
export function labelGraphic(label: NonNullable<SceneRoute["label"]>): string {
  const chips: RadioChip[] = label.chips || [
    {
      width: label.width,
      height: label.height,
      lines: label.lines,
    },
  ];
  const vertical = label.layout === "vertical";
  let x = label.x - label.width / 2,
    y = label.y - label.height / 2;
  let svg =
    chips.length > 1
      ? `<path data-radio-bridge="true" d="${vertical ? `M${label.x} ${y}V${y + label.height}` : `M${x} ${label.y}H${x + label.width}`}" fill="none" stroke="#26313e" stroke-width="1.5"/>`
      : "";
  for (const chip of chips) {
    const w = chip.width,
      h = chip.height,
      chipX = vertical ? label.x - w / 2 : x,
      chipY = vertical ? y + h / 2 : label.y,
      y0 = chipY - h / 2,
      points = [
        { x: chipX, y: chipY },
        { x: chipX + 15, y: y0 },
        { x: chipX + w - 15, y: y0 },
        { x: chipX + w, y: chipY },
        { x: chipX + w - 15, y: y0 + h },
        { x: chipX + 15, y: y0 + h },
      ];
    const polygon = points.map((p) => `${p.x},${p.y}`).join(" ");
    const card = chip.card;
    svg += `<g data-radio-chip="true" data-radio-center-y="${chipY}" fill="#151515"><polygon data-radio-background="true" points="${polygon}" fill="${card?.fill ?? "white"}" stroke="#26313e" stroke-width="1.5"/>`;
    if (!card) {
      svg += `<g data-radio-name="true">${svgText(chip.lines, chipX + w / 2, chipY + 4, 13, "normal", "middle")}</g>`;
    } else {
      const center = chipX + w / 2;
      const context = chip.context || [];
      const details = chip.details || [];
      let rowTop = y0 + 6;
      if (context.length) {
        svg += `<g data-radio-context="true">${svgText(context, center, rowTop + 9, RADIO_CARD_DETAIL_SIZE, "normal", "middle", RADIO_CARD_LINE_HEIGHT)}</g>`;
        rowTop += context.length * RADIO_CARD_LINE_HEIGHT;
      }
      svg += `<g data-radio-name="true">${svgText(chip.lines, center, rowTop + 14, RADIO_CARD_TITLE_SIZE, "bold", "middle", 18)}</g>`;
      rowTop += Math.max(1, chip.lines.length) * 18;
      if (details.length) {
        svg += `<g data-radio-details="true">${svgText(details, center, rowTop + 9, RADIO_CARD_DETAIL_SIZE, "normal", "middle", RADIO_CARD_LINE_HEIGHT)}</g>`;
        rowTop += details.length * RADIO_CARD_LINE_HEIGHT;
      }
      rowTop += RADIO_CARD_FOOTER_MARGIN;
      let badgeX = chipX + RADIO_CARD_PAD;
      if (!card.quickDial || chip.dialBelowBadges) {
        const badgesWidth = card.badges.reduce(
          (sum, badge) => sum + badge.width,
          0,
        );
        badgeX = center - badgesWidth / 2;
      }
      for (const badge of card.badges) {
        svg += `<g data-radio-color="${badge.color}" fill="${badge.ink}"><rect x="${badgeX}" y="${rowTop}" width="${badge.width}" height="${RADIO_CARD_BADGE_HEIGHT}" fill="${badge.color}" stroke="#26313e" stroke-width="0.6"/>${svgText([badge.label], badgeX + badge.width / 2, rowTop + 9.5, 9, "bold", "middle")}</g>`;
        badgeX += badge.width;
      }
      if (chip.dialLines?.length) {
        const centered = chip.dialBelowBadges || !card.badges.length;
        const dialY =
          rowTop + (chip.dialBelowBadges ? RADIO_CARD_BADGE_HEIGHT : 0) + 10;
        svg += `<g data-radio-quick-dial="true">${svgText(chip.dialLines, centered ? center : chipX + w - RADIO_CARD_PAD, dialY, RADIO_CARD_DETAIL_SIZE, "normal", centered ? "middle" : "end", RADIO_CARD_LINE_HEIGHT)}</g>`;
      }
    }
    svg += "</g>";
    if (vertical) y += h + RADIO_GAP;
    else x += w + RADIO_GAP;
  }
  return svg;
}
export function areaGraphic(area: SceneArea): string {
  return `<g data-area-frame="${esc(area.id)}"><rect x="${area.x}" y="${area.y}" width="${area.width}" height="${area.height}" rx="6" fill="${area.color}" fill-opacity="0.07" stroke="${area.color}" stroke-width="1"/>${svgText(area.title, area.x + 12, area.y + 19, 14, "bold", "start", 18)}</g>`;
}
export function sceneContent(scene: Scene): string {
  return (
    `<g font-family="Arial, Helvetica, sans-serif" fill="#161d25">` +
    scene.areas.map(areaGraphic).join("") +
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
