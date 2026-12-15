import type {
  Talkgroup,
  Project,
  CommunicationGroup,
  CatalogEntry,
} from "./model";
import { baseCatalog, talkgroupKey } from "./catalog";
import { textWidth, wrapToWidth } from "./text";

// Nutzerkreisfarben der IdF-Rufgruppenkarten.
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
    if (
      name !== "228_TBZ*" &&
      (/_TBZ\*?$/.test(name) || /^MARSCH\*?$/.test(name))
    )
      return all;
    return [];
  }
  if (t.mode !== "TMO") return [];
  if (/^NRW_(RTZ|ZBV)_/.test(name))
    return [...np, radioPalette.police, radioPalette.municipal];
  if (/_(ANRUF|BOS)$/.test(name)) return all;
  if (/_FW$/.test(name) || /^[A-Z]+_\d+$/.test(name))
    return [...np, radioPalette.thw];
  if (/_(RD|HIORG)$/.test(name)) return np;
  if (/_ANRUF_POL$/.test(name) || /^BU_/.test(name))
    return [radioPalette.police];
  if (/^T_/.test(name)) return [radioPalette.thw];
  if (/^NRW_(ASB|DLRG|DRK|JUH|MHD)$/.test(name)) return np;
  return [];
}
export type RadioChip = {
  width: number;
  height: number;
  fontSize: number;
  text: string;
  lines: string[];
  card?: DigitalRadioCard;
};
type DigitalRadioCard = {
  note: string;
  fill: string;
  colors: string[];
};
const standardEntries = new Map(
  baseCatalog.entries.map((entry) => [talkgroupKey(entry), entry]),
);

const organizationColors = new Map([
  ["Feuerwehr", radioPalette.fire],
  ["Rettungsdienst", radioPalette.rescue],
  ["Katastrophenschutz", radioPalette.civil],
  ["THW", radioPalette.thw],
  ["Polizei", radioPalette.police],
  ["Rettungshubschrauber", radioPalette.air],
  ["Ordnungsbehörden", radioPalette.municipal],
]);
const tmoBackgrounds = {
  regional: "#a2afb9",
  pool: "#99cf53",
  overregional: "#ce9ab4",
  general: "#a8c6df",
};

export function catalogTalkgroup(entry: CatalogEntry): Talkgroup {
  const { mode, name, id, quickDial } = entry;
  const group: Talkgroup = { mode, name, catalogId: id };
  if (quickDial) group.quickDial = quickDial;
  if (entry !== standardEntries.get(talkgroupKey(entry)) && isDigital(mode)) {
    group.cardDetails = {
      context:
        entry.displayName ||
        [entry.region, entry.category].filter(Boolean).join(" · "),
      note: entry.note,
      organizations: entry.organizations?.length
        ? entry.organizations
        : [entry.organization],
    };
  }
  return group;
}

function isDigital(mode: Talkgroup["mode"]) {
  return mode === "TMO" || mode === "DMO" || mode === "TMOa";
}

export function digitalRadioCard(t: Talkgroup): DigitalRadioCard | undefined {
  if (!isDigital(t.mode)) return;
  const standard = standardEntries.get(talkgroupKey(t));
  const name = t.name.trim().toUpperCase();
  const custom = t.cardDetails;
  const pool = standard?.category === "Regional · Pool";
  let note = custom?.note ?? standard?.note ?? "";
  let colors = standard ? radioColors(standard) : [];
  let fill = "#ffffff";
  if (t.mode === "TMO") {
    if (pool) {
      fill = tmoBackgrounds.pool;
    } else if (
      standard?.category.startsWith("Regional · ") ||
      standard?.category === "Polizei · Anruf"
    ) {
      fill = tmoBackgrounds.regional;
    } else if (
      standard &&
      /^(NRW_(RTZ|ZBV)_\d+|TBZ_\d+_(BOS|NW|UNI))$/.test(name)
    ) {
      fill = tmoBackgrounds.overregional;
      if (!custom) {
        if (name.startsWith("NRW_RTZ")) note = "Mit der Leitstelle abstimmen";
        else if (name.startsWith("NRW_ZBV")) note = "Vorab beantragen";
        else if (name.endsWith("_NW") || name.endsWith("_UNI"))
          note = "Vorab beantragen · Gebiet und Nutzerkreis lageabhängig";
        else if (name === "TBZ_8345_BOS")
          note = "TUIS · Werkfeuerwehr bevorrechtigt";
        else if (/^TBZ_83(5[6-9]|60)_BOS$/.test(name)) note = "Marschrufgruppe";
      }
    } else if (standard) {
      fill = tmoBackgrounds.general;
    }
    if (custom?.background) fill = tmoBackgrounds[custom.background];
  } else {
    fill = "#d7d7d7";
    if (standard && t.mode === "DMO" && !custom) {
      if (/_(F|K|R)\*?$/.test(name)) {
        note = "Bevorrechtigte Nutzung";
      } else if (name === "228_TBZ*") {
        note = "In NRW dauerhaft der Justiz zugewiesen";
      }
    }
  }
  if (custom?.organizations.some((org) => organizationColors.has(org))) {
    colors = custom.organizations.flatMap(
      (org) => organizationColors.get(org) || [],
    );
  }
  return { fill, note, colors: [...new Set(colors)] };
}
const RADIO_CARD_WIDTH = 160;
const RADIO_CARD_HEIGHT = 44;
export const RADIO_CARD_NAME_SIZE = 13;
export const RADIO_GAP = 8;
export type RadioLayout = "horizontal" | "vertical";
export function radioLayout(p: Project, c: CommunicationGroup): RadioLayout {
  const main = p.hierarchy.filter(
    (r) => r.parentId === c.sourceId && r.placement === "main",
  );
  return c.targetIds.every((id) => main.some((r) => r.childId === id)) &&
    (main.length === 1 ||
      p.nodes.find((n) => n.id === c.sourceId)?.childrenLayout === "vertical")
    ? "vertical"
    : "horizontal";
}
export function talkText(t: Talkgroup, showMode = false): string {
  return showMode && t.name ? `${t.mode} · ${t.name}` : t.name;
}

export function radioChip(
  t: Talkgroup,
  view?: Pick<
    Project["view"],
    "coloredRadioBackgrounds" | "showCommunicationModes"
  >,
): RadioChip {
  const textSpace = RADIO_CARD_WIDTH - 34;
  const text = talkText(t, view?.showCommunicationModes).trim();
  const labelWidth = textWidth(text, RADIO_CARD_NAME_SIZE, true);
  const fittedSize =
    (RADIO_CARD_NAME_SIZE * textSpace) / Math.max(1, labelWidth);
  const fontSize = Math.max(
    11,
    Math.min(RADIO_CARD_NAME_SIZE, Math.floor(fittedSize * 10) / 10),
  );
  const lines = wrapToWidth(text, textSpace, fontSize, true);
  if (lines.length > 2) {
    let last = lines[1];
    while (textWidth(last + "…", fontSize, true) > textSpace)
      last = last.slice(0, -1);
    lines[1] = last.trimEnd() + "…";
    lines.length = 2;
  }
  const card = digitalRadioCard(t);
  return {
    width: RADIO_CARD_WIDTH,
    height: RADIO_CARD_HEIGHT,
    fontSize,
    text,
    lines,
    card:
      card && view?.coloredRadioBackgrounds === false
        ? { ...card, fill: "white", colors: [] }
        : card,
  };
}
export function radioLabelMetrics(
  talkgroups: Talkgroup[],
  layout: RadioLayout = "horizontal",
) {
  return arrangeRadioChips(
    talkgroups.map((group) => radioChip(group)),
    layout,
  );
}
export function arrangeRadioChips(chips: RadioChip[], layout: RadioLayout) {
  const width =
    layout === "vertical"
      ? Math.max(0, ...chips.map((c) => c.width))
      : chips.reduce((s, c) => s + c.width, 0) +
        Math.max(0, chips.length - 1) * RADIO_GAP;
  const height =
    layout === "vertical"
      ? chips.reduce((s, c) => s + c.height, 0) +
        Math.max(0, chips.length - 1) * RADIO_GAP
      : Math.max(0, ...chips.map((c) => c.height));
  return { chips, layout, lines: chips.flatMap((c) => c.lines), width, height };
}
