import { compareNodes } from "./ordering";
import { radioLabelMetrics, radioLayout } from "./radio-display";
import { textWidth, wrapToWidth } from "./text";
import {
  childrenOf,
  type OrganizationNode,
  type Project,
  type Talkgroup,
} from "./model";
import { strengthText } from "./strength";

export type Rect = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };
export function wrapText(text: string, maxChars: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      if (!word) continue;
      if ((line + " " + word).trim().length > maxChars && line) {
        lines.push(line);
        line = "";
      }
      if (word.length > maxChars) {
        if (line) {
          lines.push(line);
          line = "";
        }
        for (let i = 0; i < word.length; i += maxChars) {
          const part = word.slice(i, i + maxChars);
          if (part.length === maxChars) lines.push(part);
          else line = part;
        }
      } else line = (line + " " + word).trim();
    }
    if (line) lines.push(line);
    if (!paragraph) lines.push("");
  }
  return lines.length ? lines : [""];
}
export const titleOf = (n: OrganizationNode) =>
  [n.number ? n.number + "." : "", n.label].filter(Boolean).join(" ");
export const talkText = (t: Talkgroup, p: Project) =>
  p.view.showCommunicationModes ? `${t.mode} · ${t.name}` : t.name;
export type InfoRow = {
  label: string;
  value: string;
  underlineTotal?: boolean;
};
export function visibleRows(n: OrganizationNode, p: Project): InfoRow[] {
  if (!p.view.showInfo || !n.showInfo) return [];
  const rows: InfoRow[] = [];
  if (n.organization.trim())
    rows.push({ label: "Organisation", value: n.organization });
  const strength = strengthText(n);
  if (p.view.showStrength && strength)
    rows.push({ label: "Stärke", value: strength, underlineTotal: true });
  rows.push(
    ...n.fields
      .filter(
        (f) =>
          f.visible &&
          (p.view.showContacts || !f.contact) &&
          (n.keepEmptyFields || f.value),
      )
      .map((f) => ({ label: f.label, value: f.value })),
  );
  if (
    p.view.showTalkgroups &&
    p.view.mode === "radio" &&
    n.internalTalkgroups.length
  )
    rows.push({
      label: "Intern",
      value: n.internalTalkgroups.map((t) => talkText(t, p)).join("\n"),
    });
  if (p.view.showNotes && n.notes)
    rows.push({ label: "Hinweis", value: n.notes });
  return rows;
}
export const ELEMENT_WIDTH = 280;
export const ELEMENT_MIN_HEIGHT = 160;
export const ELEMENT_PADDING = 8;
export function nodeMetrics(n: OrganizationNode, p: Project) {
  const rows = visibleRows(n, p),
    titleText = titleOf(n).replace(/\s+/g, " ").trim();
  const width = Math.max(
    ELEMENT_WIDTH,
    Math.ceil(textWidth(titleText, 12, true) + 24),
  );
  const titleFontSize = Math.min(
    16,
    (16 * (width - 24)) / Math.max(1, textWidth(titleText, 16, true)),
  );
  const titleHeight = 34,
    bodyTop = titleHeight + ELEMENT_PADDING;
  const side = rows.length > 0 && n.infoPlacement === "right";
  const symbolX = side ? ELEMENT_PADDING : (width - 82) / 2,
    symbolY = bodyTop;
  const caption =
    p.view.showCallsigns && (n.shortName || n.callsign)
      ? wrapToWidth(n.shortName || n.callsign, side ? 84 : width - 24, 12)
      : [];
  const captionY = symbolY + 78 + (caption.length ? 16 : 0);
  const symbolBlockHeight = 78 + (caption.length ? caption.length * 16 + 4 : 0);
  const tableX = side ? 98 : ELEMENT_PADDING,
    tableWidth = width - tableX - ELEMENT_PADDING;
  const valueSpace = tableWidth - 96;
  const table = rows.map((r) => {
    const value = r.value || (n.keepEmptyFields ? "________________" : "");
    const stacked =
      textWidth(r.label, 12, true) > 74 || textWidth(value) > valueSpace;
    const labels = wrapToWidth(
        r.label,
        stacked ? tableWidth - 12 : 74,
        12,
        true,
      ),
      values = wrapToWidth(value, stacked ? tableWidth - 12 : valueSpace);
    const rowHeight =
      (stacked
        ? labels.length + values.length
        : Math.max(labels.length, values.length)) *
        16 +
      8;
    return {
      ...r,
      stacked,
      labels,
      values,
      rowHeight,
      valueOffsetX: stacked ? 6 : 90,
      valueOffsetY: 17 + (stacked ? labels.length * 16 : 0),
    };
  });
  const tableHeight = table.reduce((sum, r) => sum + r.rowHeight, 0);
  const tableY = side
    ? bodyTop
    : bodyTop + symbolBlockHeight + (rows.length ? 8 : 0);
  const bodyBottom = side
    ? Math.max(bodyTop + symbolBlockHeight, tableY + tableHeight)
    : rows.length
      ? tableY + tableHeight
      : bodyTop + symbolBlockHeight;
  const detail = n.tacticalText
    ? wrapToWidth(n.tacticalText, width - 24, 13)
    : [];
  const detailY = bodyBottom + (detail.length ? 18 : 0);
  const detailBottom =
    bodyBottom + (detail.length ? detail.length * 16 + 6 : 0);
  const height = Math.max(ELEMENT_MIN_HEIGHT, detailBottom + ELEMENT_PADDING);
  return {
    width,
    height,
    title: [titleText],
    titleHeight,
    titleFontSize,
    side,
    table,
    tableX,
    tableY,
    tableWidth,
    tableHeight,
    bodyTop,
    bodyBottom,
    bodyHeight: bodyBottom - titleHeight,
    symbolX,
    symbolY,
    symbolBlockHeight,
    caption,
    captionY,
    detail,
    detailY,
  };
}
export function nodeSize(n: OrganizationNode, p: Project): Size {
  const { width, height } = nodeMetrics(n, p);
  return { width, height };
}
export function communicationLabelSize(
  p: Project,
  source: string,
  targets?: string[],
  centeredTarget?: string,
) {
  const groups =
    p.view.showTalkgroups && p.view.mode === "radio"
      ? p.communications.filter(
          (c) =>
            !c.additional &&
            c.sourceId === source &&
            (!targets || c.targetIds.some((id) => targets.includes(id))),
        )
      : [];
  const sizes = groups.map((c) =>
    radioLabelMetrics(
      c.talkgroups,
      c.targetIds.length === 1 && c.targetIds[0] === centeredTarget
        ? "vertical"
        : radioLayout(p, c),
    ),
  );
  const mainTargets =
    targets ??
    childrenOf(p, source)
      .filter((r) => r.placement === "main")
      .map((r) => r.childId);
  const junctionTails = sizes.flatMap((size, i) =>
    size.layout === "vertical" &&
    size.chips.length > 1 &&
    mainTargets.length > 1 &&
    mainTargets.every((id) => groups[i].targetIds.includes(id))
      ? [size.height - size.chips[0].height / 2]
      : [],
  );

  return {
    width: Math.max(0, ...sizes.map((s) => s.width)),
    height: Math.max(0, ...sizes.map((s) => s.height)),
    junctionTail: Math.max(0, ...junctionTails),
  };
}
type Box = {
  width: number;
  height: number;
  positions: Record<string, { x: number; y: number }>;
};
export function verticalBranchGap(p: Project, source: string): number {
  const main = childrenOf(p, source)
    .filter((r) => r.placement === "main")
    .map((r) => r.childId);
  const groups = p.communications.filter(
    (c) =>
      !c.additional &&
      c.sourceId === source &&
      c.targetIds.some((id) => main.includes(id)),
  );
  const hasSeparate = groups.some((c) =>
    main.some((id) => !c.targetIds.includes(id)),
  );
  return hasSeparate
    ? Math.max(28, communicationLabelSize(p, source, main).width + 24)
    : Math.max(
        28,
        Math.ceil(communicationLabelSize(p, source, main).width / 2) + 12,
      );
}
export function autoLayout(
  p: Project,
  only?: string[],
  preserveManual = false,
): Project["positions"] {
  const map = new Map(p.nodes.map((n) => [n.id, n])),
    active = new Set<string>(),
    completed = new Set<string>();
  const compact = p.view.compactLayout !== false,
    gap = compact ? 24 : 58;
  function subtree(id: string): Box {
    const n = map.get(id)!,
      size = nodeSize(n, p);
    if (active.has(id))
      throw new Error("Zyklische Unterstellung kann nicht angeordnet werden.");
    active.add(id);
    completed.add(id);
    const relations = childrenOf(p, id).filter((r) => map.has(r.childId));
    const list = (placement: string) =>
      relations
        .filter((r) => r.placement === placement)
        .map((r) => ({ id: r.childId, box: subtree(r.childId) }));
    const main = list("main"),
      left = list("left"),
      right = list("right");
    const positions: Box["positions"] = {};
    const put = (box: Box, x: number, y: number) => {
      for (const [key, pos] of Object.entries(box.positions))
        positions[key] = { x: x + pos.x, y: y + pos.y };
    };
    let rootX = 0;
    const childOffsets: { item: (typeof main)[number]; x: number }[] = [];
    if (n.childrenLayout === "horizontal") {
      let x = 0;
      for (const item of main) {
        childOffsets.push({ item, x });
        x += item.box.width + gap;
      }
      if (main.length) {
        const first = childOffsets[0],
          last = childOffsets.at(-1)!;
        const a =
          first.x +
          first.item.box.positions[first.item.id].x +
          nodeSize(map.get(first.item.id)!, p).width / 2;
        const b =
          last.x +
          last.item.box.positions[last.item.id].x +
          nodeSize(map.get(last.item.id)!, p).width / 2;
        rootX = (a + b) / 2 - size.width / 2;
      }
    } else {
      const column =
        Math.max(0, ...main.map((item) => item.box.positions[item.id].x)) +
        (compact
          ? verticalBranchGap(p, id)
          : Math.max(58, verticalBranchGap(p, id)));
      rootX = -size.width / 2;
      for (const item of main)
        childOffsets.push({ item, x: column - item.box.positions[item.id].x });
    }
    positions[id] = { x: rootX, y: 0 };
    let rowBottom = size.height;
    for (const [items, side] of [
      [left, "left"],
      [right, "right"],
    ] as const) {
      const clearance = communicationLabelSize(
        p,
        id,
        items.map((s) => s.id),
      );
      const sideGap = compact ? Math.max(24, clearance.width + 24) : 310;
      let nextY = 0;
      for (let i = 0; i < items.length; i++) {
        const item = items[i],
          root = item.box.positions[item.id],
          childSize = nodeSize(map.get(item.id)!, p);
        const x =
          side === "left"
            ? rootX - sideGap - item.box.width
            : rootX + size.width + sideGap;
        const y =
          i === 0 ? size.height / 2 - root.y - childSize.height / 2 : nextY;
        put(item.box, x, y);
        nextY = y + item.box.height + gap;
        rowBottom = Math.max(rowBottom, y + item.box.height);
      }
    }
    const centeredTarget =
      n.childrenLayout === "horizontal"
        ? childOffsets.find(
            ({ item, x }) =>
              x +
                item.box.positions[item.id].x +
                nodeSize(map.get(item.id)!, p).width / 2 ===
              rootX + size.width / 2,
          )?.item.id
        : undefined;
    const clearance = communicationLabelSize(
      p,
      id,
      main.map((s) => s.id),
      centeredTarget,
    );
    const stackedBranches = n.childrenLayout === "vertical" && main.length > 1;
    let y =
      rowBottom +
      (compact
        ? Math.max(
            60,
            (stackedBranches
              ? Math.min(32, clearance.height)
              : clearance.height) + 28,
          )
        : Math.max(146, stackedBranches ? 0 : clearance.height + 8));
    for (const [index, { item, x }] of childOffsets.entries()) {
      put(item.box, x, y);
      if (n.childrenLayout === "vertical") {
        y += item.box.height + (compact ? 28 : 104);
        const next = childOffsets[index + 1]?.item;
        if (index === 0 && next && clearance.junctionTail) {
          const first = positions[item.id];
          const firstCenter =
            first.y + nodeSize(map.get(item.id)!, p).height / 2;
          const nextCenterOffset =
            next.box.positions[next.id].y +
            nodeSize(map.get(next.id)!, p).height / 2;
          y = Math.max(
            y,
            firstCenter + clearance.junctionTail + 8 - nextCenterOffset,
          );
        }
      }
    }
    const rectangles = Object.entries(positions).map(([key, pos]) => ({
      ...pos,
      ...nodeSize(map.get(key)!, p),
    }));
    // Breite gemeinsamer Rufgruppenfelder auch zwischen benachbarten Teilbäumen freihalten.
    if (clearance.width)
      rectangles.push({
        x: rootX + size.width / 2 - clearance.width / 2,
        y: rowBottom,
        width: clearance.width,
        height: 0,
      });
    const b = bounds(rectangles);
    for (const pos of Object.values(positions)) {
      pos.x -= b.x;
      pos.y -= b.y;
    }
    active.delete(id);
    return { width: b.width, height: b.height, positions };
  }
  const roots = p.nodes
    .filter((n) => !p.hierarchy.some((r) => r.childId === n.id))
    .sort(compareNodes);
  const positions: Project["positions"] = {};
  let offset = 30;
  for (const root of roots) {
    const box = subtree(root.id);
    for (const [id, pos] of Object.entries(box.positions))
      positions[id] = { x: pos.x + offset, y: pos.y + 30, fixed: false };
    offset += box.width + (compact ? 44 : 140);
  }
  if (completed.size !== p.nodes.length)
    throw new Error("Die Organisationsstruktur enthält einen Zyklus.");
  const scope = only ? new Set(only) : null;
  for (const n of p.nodes) {
    const old = p.positions[n.id];
    if (
      old &&
      (old.fixed ||
        (preserveManual && old.manual) ||
        (scope && !scope.has(n.id)))
    )
      positions[n.id] = { ...old };
  }
  return positions;
}
export function bounds(rects: Rect[]): Rect {
  if (!rects.length) return { x: 0, y: 0, width: 500, height: 300 };
  const minX = Math.min(...rects.map((r) => r.x)),
    minY = Math.min(...rects.map((r) => r.y));
  return {
    x: minX,
    y: minY,
    width: Math.max(...rects.map((r) => r.x + r.width)) - minX,
    height: Math.max(...rects.map((r) => r.y + r.height)) - minY,
  };
}
