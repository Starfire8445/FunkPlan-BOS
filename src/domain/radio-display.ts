import type { Talkgroup, Project, CommunicationGroup } from "./model";
import { textWidth } from "./text";

// Farbfolge der Nutzerkreis-Streifen auf der bereitgestellten IdF-Taschenkarte.
export const radioPalette = {
  fire: "#ff0000",
  rescue: "#ffffff",
  civil: "#ffc000",
  thw: "#0070c0",
  police: "#00b050",
  air: "#ffff00",
  municipal: "#262626",
};
const np = [radioPalette.fire, radioPalette.rescue, radioPalette.civil];
const all = [
  ...np,
  radioPalette.thw,
  radioPalette.police,
  radioPalette.air,
  radioPalette.municipal,
];
export function radioColors(t: Talkgroup): string[] {
  const name = t.name.trim().toUpperCase();
  if (t.mode === "DMO") {
    if (/_F\*?$/.test(name)) return [radioPalette.fire];
    if (/_K\*?$/.test(name)) return [radioPalette.civil];
    if (/_R\*?$/.test(name)) return [radioPalette.rescue];
    if (/_TBZ\*?$/.test(name) || /^MARSCH\*?$/.test(name)) return all;
    return [radioPalette.rescue];
  }
  if (t.mode !== "TMO") return [radioPalette.rescue];
  if (/^NRW_(RTZ|ZBV)_/.test(name))
    return [...np, radioPalette.police, radioPalette.municipal];
  if (/^TBZ_\d+_(BOS|UNI|NW)$/.test(name) || /_(ANRUF|BOS)$/.test(name))
    return all;
  if (/_FW$/.test(name) || /^[A-Z]+_\d+$/.test(name))
    return [...np, radioPalette.thw];
  if (/_(RD|HIORG)$/.test(name)) return np;
  if (/_ANRUF_POL$/.test(name) || /^BU_/.test(name))
    return [radioPalette.police];
  if (/^T_/.test(name)) return [radioPalette.thw];
  if (/^NRW_(ASB|DLRG|DRK|JUH|MHD)$/.test(name)) return np;
  return [radioPalette.rescue];
}
export type RadioChip = {
  width: number;
  height: number;
  lines: string[];
  colors: string[];
};
export const RADIO_GAP = 8;
export type RadioLayout = "horizontal" | "vertical";
export function radioLayout(p: Project, c: CommunicationGroup): RadioLayout {
  return p.nodes.find((n) => n.id === c.sourceId)?.childrenLayout ===
    "vertical" &&
    c.targetIds.every((id) =>
      p.hierarchy.some(
        (r) =>
          r.parentId === c.sourceId &&
          r.childId === id &&
          r.placement === "main",
      ),
    )
    ? "vertical"
    : "horizontal";
}
export function radioChips(talkgroups: Talkgroup[], p: Project): RadioChip[] {
  return talkgroups.map((t) => {
    const text = p.view.showCommunicationModes
      ? `${t.mode} · ${t.name}`
      : t.name;
    // Rufgruppen bleiben einzeilig, damit alle Felder auf derselben Leitung liegen.
    return {
      width: Math.max(84, Math.ceil(textWidth(text, 13) + 34)),
      height: 32,
      lines: [text],
      colors: radioColors(t),
    };
  });
}
export function radioLabelMetrics(
  talkgroups: Talkgroup[],
  p: Project,
  layout: RadioLayout = "horizontal",
) {
  const chips = radioChips(talkgroups, p);
  const width =
    layout === "vertical"
      ? Math.max(0, ...chips.map((c) => c.width))
      : chips.reduce((s, c) => s + c.width, 0) +
        Math.max(0, chips.length - 1) * RADIO_GAP;
  const height =
    layout === "vertical"
      ? chips.reduce((s, c) => s + c.height, 0) +
        Math.max(0, chips.length - 1) * RADIO_GAP
      : chips.length
        ? 32
        : 0;
  return { chips, layout, lines: chips.flatMap((c) => c.lines), width, height };
}
