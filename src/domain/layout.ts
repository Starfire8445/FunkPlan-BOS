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
  if (p.view.showCallsigns && n.callsign)
    rows.push({ label: "OPTA", value: n.callsign });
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
  if (p.view.showNotes && n.notes)
    rows.push({ label: "Hinweis", value: n.notes });
  return rows;
}
export function nodeMetrics(n: OrganizationNode, p: Project) {
  const rows = visibleRows(n, p),
    detailText = [n.shortName, n.tacticalText].filter(Boolean).join(" · ");
  const internal =
    p.view.showTalkgroups && p.view.mode === "radio"
      ? n.internalTalkgroups.map((t) => talkText(t, p))
      : [];
  const longest = Math.max(
    titleOf(n).length * 7.7 + 20,
    detailText.length * 6.7 + 16,
    ...internal.map((s) => s.length * 6.8 + 16),
  );
  const width = rows.length
    ? n.infoPlacement === "right"
      ? 294
      : 260
    : Math.max(136, Math.min(220, longest));
  const columns = Math.max(12, Math.floor((width - 20) / 8));
  const title = wrapToWidth(titleOf(n), width - 20, 16, true),
    titleHeight = title.length * 19 + 14;
  const side = !!rows.length && n.infoPlacement === "right";
  const tableWidth = side ? width - 98 : width;
  const table = rows.map((r) => {
    const stacked = textWidth(r.label, 12, true) > 78;
    return {
      ...r,
      stacked,
      labels: wrapToWidth(r.label, stacked ? tableWidth - 10 : 78, 12, true),
      values: wrapToWidth(
        r.value || (n.keepEmptyFields ? "________________" : ""),
        stacked ? tableWidth - 10 : tableWidth - 98,
      ),
    };
  });
  const tableHeight = table.reduce(
    (total, r) =>
      total +
      (r.stacked
        ? r.labels.length + r.values.length
        : Math.max(r.labels.length, r.values.length)) *
        16 +
      8,
    0,
  );
  const bodyHeight = side ? Math.max(82, tableHeight) : 82 + tableHeight;
  const detail = detailText ? wrapToWidth(detailText, width - 16, 13) : [];
  const internalLines = internal.flatMap((t) => wrapToWidth(t, width - 16, 12));
  const height =
    titleHeight +
    bodyHeight +
    detail.length * 16 +
    (detail.length ? 5 : 0) +
    (internalLines.length ? 18 + internalLines.length * 16 : 0) +
    8;
  return {
    width,
    height,
    title,
    titleHeight,
    side,
    table,
    bodyHeight,
    detail,
    internalLines,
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
  const sizes = groups.map((c) => {
    const lines = c.talkgroups.flatMap((t) => wrapText(talkText(t, p), 31));
    return {
      width: lines.length
        ? Math.max(
            84,
            Math.min(268, Math.max(...lines.map((s) => s.length)) * 7 + 28),
          )
        : 0,
      height: lines.length ? Math.max(30, lines.length * 18 + 10) : 0,
    };
  });
  return {
    width: Math.max(0, ...sizes.map((s) => s.width)),
    height: Math.max(0, ...sizes.map((s) => s.height)),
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
  const map = new Map(p.nodes.map((n) => [n.id, n])),
    active = new Set<string>(),
    completed = new Set<string>();
  const compact = p.view.compactLayout !== false,
    gap = compact ? 22 : 58;
  function subtree(id: string): Box {
    const n = map.get(id)!,
      size = nodeSize(n, p);
    if (active.has(id))
      throw new Error("Zyklische Unterstellung kann nicht angeordnet werden.");
    active.add(id);
    completed.add(id);
    const rels = childrenOf(p, id).filter((r) => map.has(r.childId));
    const list = (placement: string) =>
      rels
        .filter((r) => r.placement === placement)
        .map((r) => ({ id: r.childId, box: subtree(r.childId) }));
    const main = list("main"),
      left = list("left"),
      right = list("right");
    const sideGap = (children: typeof left) =>
      compact
        ? Math.max(
            24,
            communicationLabelSize(
              p,
              id,
              children.map((s) => s.id),
            ).width + 24,
          )
        : 310;
    const leftGap = sideGap(left),
      rightGap = sideGap(right);
    const leftWidth = left.length
      ? Math.max(...left.map((s) => s.box.width)) + leftGap
      : 0;
    const rightWidth = right.length
      ? Math.max(...right.map((s) => s.box.width)) + rightGap
      : 0;
    const horizontal = n.childrenLayout === "horizontal";
    const childrenWidth = horizontal
      ? main.reduce((a, s) => a + s.box.width, 0) +
        Math.max(0, main.length - 1) * gap
      : Math.max(0, ...main.map((s) => s.box.width)) + (main.length ? 44 : 0);
    const rowWidth = leftWidth + size.width + rightWidth,
      width = Math.max(rowWidth, childrenWidth);
    const rowX = (width - rowWidth) / 2,
      nodeX = rowX + leftWidth;
    const sideHeight = (items: typeof left) =>
      items.reduce((sum, item) => sum + item.box.height, 0) +
      Math.max(0, items.length - 1) * gap;
    const rowHeight = Math.max(
      size.height,
      sideHeight(left),
      sideHeight(right),
    );
    const positions: Box["positions"] = { [id]: { x: nodeX, y: 0 } };
    const place = (box: Box, x: number, y: number) => {
      for (const [k, pos] of Object.entries(box.positions))
        positions[k] = { x: x + pos.x, y: y + pos.y };
    };
    let yy = 0;
    for (const item of left) {
      place(item.box, nodeX - leftGap - item.box.width, yy);
      yy += item.box.height + gap;
    }
    yy = 0;
    for (const item of right) {
      place(item.box, nodeX + size.width + rightGap, yy);
      yy += item.box.height + gap;
    }
    const clearance = communicationLabelSize(
      p,
      id,
      main.map((s) => s.id),
    );
    const levelGap = compact ? Math.max(54, clearance.height + 24) : 146;
    let x = (width - childrenWidth) / 2,
      y = rowHeight + levelGap,
      bottom = rowHeight;
    for (const item of main) {
      if (horizontal) {
        place(item.box, x, y);
        x += item.box.width + gap;
        bottom = Math.max(bottom, y + item.box.height);
      } else {
        place(item.box, (width - item.box.width) / 2 + 22, y);
        y += item.box.height + (compact ? 20 : 104);
        bottom = y - (compact ? 20 : 104);
      }
    }
    active.delete(id);
    return { width, height: bottom, positions };
  }
  const roots = p.nodes.filter(
    (n) => !p.hierarchy.some((r) => r.childId === n.id),
  );
  const positions: Project["positions"] = {};
  let offset = 30;
  for (const root of roots) {
    const box = subtree(root.id);
    for (const [id, point] of Object.entries(box.positions))
      positions[id] = { x: point.x + offset, y: point.y + 30, fixed: false };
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
