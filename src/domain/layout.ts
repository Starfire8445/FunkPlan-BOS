import { childrenOf, type OrganizationNode, type Project } from "./model";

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
export function visibleRows(
  n: OrganizationNode,
  p: Project,
): { label: string; value: string }[] {
  if (!p.view.showInfo || !n.showInfo) return [];
  const rows = [];
  if (p.view.showCallsigns && n.callsign)
    rows.push({ label: "Funk", value: n.callsign });
  if (p.view.showStrength && n.strength)
    rows.push({ label: "Stärke", value: n.strength });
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
  if (p.view.showNotes && n.notes)
    rows.push({ label: "Hinweis", value: n.notes });
  return rows;
}
export function nodeSize(n: OrganizationNode, p: Project): Size {
  const width = 294;
  const titleHeight = wrapText(titleOf(n), 34).length * 19 + 14;
  const rowHeights = visibleRows(n, p).map(
    (r) =>
      Math.max(
        wrapText(r.label, 14).length,
        wrapText(r.value, n.infoPlacement === "right" ? 16 : 30).length,
      ) *
        16 +
      8,
  );
  const tableH = rowHeights.reduce((s, n) => s + n, 0);
  const detailText = [n.shortName, n.tacticalText].filter(Boolean).join(" · ");
  const detail = detailText ? wrapText(detailText, 34).length * 16 + 5 : 0;
  const talks =
    p.view.showTalkgroups &&
    p.view.mode === "radio" &&
    n.internalTalkgroups.length
      ? n.internalTalkgroups.length * 18 + 20
      : 0;
  return {
    width,
    height:
      titleHeight +
      (n.infoPlacement === "bottom" ? 82 + tableH : Math.max(82, tableH)) +
      detail +
      talks +
      8,
  };
}
type Box = {
  width: number;
  height: number;
  positions: Record<string, { x: number; y: number }>;
};
export function autoLayout(
  p: Project,
  only?: string[],
  preserveManual = false,
): Project["positions"] {
  const map = new Map(p.nodes.map((n) => [n.id, n]));
  const active = new Set<string>();
  const completed = new Set<string>();
  const gap = 58,
    levelGap = 146;
  function subtree(id: string): Box {
    const n = map.get(id)!;
    const size = nodeSize(n, p);
    if (active.has(id))
      throw new Error("Zyklische Unterstellung kann nicht angeordnet werden.");
    active.add(id);
    completed.add(id);
    const rels = childrenOf(p, id).filter((r) => map.has(r.childId));
    const main = rels
      .filter((r) => r.placement === "main")
      .map((r) => ({ id: r.childId, box: subtree(r.childId) }));
    const sides = (side: string) =>
      rels
        .filter((r) => r.placement === side)
        .map((r) => ({ id: r.childId, box: subtree(r.childId) }));
    const left = sides("left"),
      right = sides("right");
    const sideGap = 310;
    const lWidth = left.length
      ? Math.max(...left.map((s) => s.box.width)) + sideGap
      : 0;
    const rWidth = right.length
      ? Math.max(...right.map((s) => s.box.width)) + sideGap
      : 0;
    const horizontal = n.childrenLayout === "horizontal";
    const childrenWidth = horizontal
      ? main.reduce((a, s) => a + s.box.width, 0) +
        Math.max(0, main.length - 1) * gap
      : Math.max(0, ...main.map((s) => s.box.width)) + (main.length ? 48 : 0);
    const coreWidth = Math.max(size.width, childrenWidth);
    const sideH = (s: typeof left) =>
      s.reduce((a, c) => a + c.box.height + gap, 0) - (s.length ? gap : 0);
    const rowHeight = Math.max(size.height, sideH(left), sideH(right));
    const width = lWidth + coreWidth + rWidth;
    const positions: Box["positions"] = {
      [id]: { x: lWidth + (coreWidth - size.width) / 2, y: 0 },
    };
    const place = (box: Box, x: number, y: number) => {
      for (const [k, pos] of Object.entries(box.positions))
        positions[k] = { x: x + pos.x, y: y + pos.y };
    };
    let yy = 0;
    for (const s of left) {
      place(s.box, lWidth - sideGap - s.box.width, yy);
      yy += s.box.height + gap;
    }
    yy = 0;
    for (const s of right) {
      place(s.box, lWidth + coreWidth + sideGap, yy);
      yy += s.box.height + gap;
    }
    let x = lWidth + (coreWidth - childrenWidth) / 2,
      y = rowHeight + levelGap;
    let bottom = rowHeight;
    for (const s of main) {
      if (horizontal) {
        place(s.box, x, y);
        x += s.box.width + gap;
        bottom = Math.max(bottom, y + s.box.height);
      } else {
        place(s.box, lWidth + (coreWidth - s.box.width) / 2 + 24, y);
        y += s.box.height + 104;
        bottom = y - 104;
      }
    }
    active.delete(id);
    return { width, height: bottom, positions };
  }
  const roots = p.nodes.filter(
    (n) => !p.hierarchy.some((r) => r.childId === n.id),
  );
  const positions: Project["positions"] = {};
  let offset = 50;
  for (const root of roots) {
    const box = subtree(root.id);
    for (const [id, point] of Object.entries(box.positions))
      positions[id] = { x: point.x + offset, y: point.y + 50, fixed: false };
    offset += box.width + 140;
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
