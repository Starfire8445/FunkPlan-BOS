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
  lines: string[];
  card?: DigitalRadioCard;
  context?: string[];
  details?: string[];
  dialLines?: string[];
  dialBelowBadges?: boolean;
};
const audience = new Map([
  [radioPalette.fire, { label: "FW", ink: "#151515" }],
  [radioPalette.rescue, { label: "RD", ink: "#151515" }],
  [radioPalette.civil, { label: "KatS", ink: "#151515" }],
  [radioPalette.thw, { label: "THW", ink: "#ffffff" }],
  [radioPalette.police, { label: "POL", ink: "#151515" }],
  [radioPalette.air, { label: "RTH", ink: "#151515" }],
  [radioPalette.municipal, { label: "OA", ink: "#ffffff" }],
]);
type RadioBadge = { label: string; color: string; ink: string; width: number };
type DigitalRadioCard = {
  context: string;
  note: string;
  fill: string;
  quickDial: string;
  badges: RadioBadge[];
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
  const priorRequest =
    t.mode === "TMO" &&
    !!standard &&
    /^(NRW_ZBV_\d+|TBZ_\d+_(NW|UNI))$/.test(name);
  const variableUsers = priorRequest && name.startsWith("TBZ_");
  let context =
    custom?.context ||
    standard?.displayName ||
    standard?.category ||
    (t.mode === "TMO" ? "" : `${t.mode}-Rufgruppe`);
  let note = custom ? custom.note : pool ? "" : standard?.note || "";
  let colors = standard ? radioColors(standard) : [];
  let fill = "#ffffff";
  if (t.mode === "TMO") {
    if (pool) {
      fill = "#99cf53";
      context = standard!.region + " · Regionaler Pool";
    } else if (
      standard?.category.startsWith("Regional · ") ||
      standard?.category === "Polizei · Anruf"
    ) {
      fill = "#a2afb9";
    } else if (
      standard &&
      /^(NRW_(RTZ|ZBV)_\d+|TBZ_\d+_(BOS|NW|UNI))$/.test(name)
    ) {
      fill = "#ce9ab4";
      if (name.startsWith("NRW_RTZ")) {
        context = "NRW-landesweit · Ad-hoc-Einsatz";
        if (!custom) note = "Mit der Leitstelle abstimmen";
      } else if (name.startsWith("NRW_ZBV")) {
        context = "NRW-landesweit · Planbare Einsatzlage";
      } else if (variableUsers) {
        context = "Planbare Einsatzlage";
      } else {
        context = "In der Regel bundesweit · Ad-hoc-Einsatz";
        if (!custom && name === "TBZ_8345_BOS")
          note = "TUIS · Werkfeuerwehr bevorrechtigt";
        if (!custom && /^TBZ_83(5[6-9]|60)_BOS$/.test(name))
          note = "Marschrufgruppe";
      }
      if (priorRequest && !custom)
        note = variableUsers
          ? "Vorab beantragen · Gebiet und Nutzerkreis lageabhängig"
          : "Vorab beantragen";
    } else if (standard) {
      fill = "#a8c6df";
    }
  } else {
    fill = "#d7d7d7";
    context =
      custom?.context ||
      (standard?.category === "Objektfunk"
        ? `${t.mode} · Objektfunk`
        : `${t.mode}${standard ? ` · ${standard.category}` : "-Rufgruppe"}`);
    if (standard && t.mode === "DMO") {
      if (/_(F|K|R)\*?$/.test(name)) {
        if (!custom) note = "Bevorrechtigte Nutzung";
      } else if (name === "228_TBZ*") {
        if (!custom) note = "In NRW dauerhaft der Justiz zugewiesen";
      }
    }
  }
  if (custom?.organizations.some((org) => organizationColors.has(org))) {
    colors = custom.organizations.flatMap(
      (org) => organizationColors.get(org) || [],
    );
  }
  const badges = [...new Set(colors)].flatMap((color) => {
    const tag = audience.get(color);
    return tag
      ? [{ ...tag, color, width: Math.ceil(textWidth(tag.label, 9, true)) + 7 }]
      : [];
  });
  const dial = (t.quickDial ?? standard?.quickDial ?? "").trim();
  return {
    fill,
    context,
    note,
    badges,
    quickDial: dial && t.name.split(/\D+/).includes(dial) ? "" : dial,
  };
}
export const quickDialLabel = (card: DigitalRadioCard) =>
  card.quickDial ? `Kurzwahl ${card.quickDial}` : "";
export const RADIO_CARD_PAD = 17;
export const RADIO_CARD_TITLE_SIZE = 15;
export const RADIO_CARD_DETAIL_SIZE = 10;
export const RADIO_CARD_LINE_HEIGHT = 12;
export const RADIO_CARD_BADGE_HEIGHT = 13;
export const RADIO_CARD_FOOTER_MARGIN = 5;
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
function cardLines(
  value: string,
  width: number,
  size: number,
  max: number,
  bold = false,
) {
  if (!value.trim()) return [];
  const lines = wrapToWidth(value.trim(), width, size, bold);
  if (lines.length <= max) return lines;
  const visible = lines.slice(0, max);
  let last = visible[max - 1];
  while (last && textWidth(`${last}…`, size, bold) > width)
    last = last.slice(0, -1);
  visible[max - 1] = last.trimEnd() + "…";
  return visible;
}

export function radioChip(t: Talkgroup, showMode = false): RadioChip {
  const card = digitalRadioCard(t);
  const name = showMode && !card ? `${t.mode} · ${t.name}` : t.name;
  if (!card)
    return {
      width: Math.max(84, Math.ceil(textWidth(name, 13) + 34)),
      height: 32,
      lines: [name],
    };
  const context =
    showMode && !card.context.startsWith(t.mode)
      ? [t.mode, card.context].filter(Boolean).join(" · ")
      : card.context;
  const hasFooter = card.badges.length > 0 || !!card.quickDial;
  const footerWidth =
    card.badges.reduce((sum, badge) => sum + badge.width, 0) +
    textWidth(quickDialLabel(card), RADIO_CARD_DETAIL_SIZE) +
    (card.badges.length && card.quickDial ? 8 : 0);
  const innerWidth = Math.min(
    244,
    Math.max(
      144,
      Math.ceil(footerWidth),
      Math.ceil(textWidth(name, RADIO_CARD_TITLE_SIZE, true)),
      Math.ceil(textWidth(context, RADIO_CARD_DETAIL_SIZE)),
    ),
  );
  const headingLines = cardLines(
    context,
    innerWidth,
    RADIO_CARD_DETAIL_SIZE,
    2,
  );
  const titleLines = cardLines(
    name,
    innerWidth,
    RADIO_CARD_TITLE_SIZE,
    2,
    true,
  );
  const details = cardLines(card.note, innerWidth, RADIO_CARD_DETAIL_SIZE, 4);
  const dialLines = cardLines(
    quickDialLabel(card),
    innerWidth,
    RADIO_CARD_DETAIL_SIZE,
    2,
  );
  const dialBelowBadges =
    !!card.quickDial && card.badges.length > 0 && footerWidth > innerWidth;
  const height =
    12 +
    headingLines.length * RADIO_CARD_LINE_HEIGHT +
    Math.max(1, titleLines.length) * 18 +
    details.length * RADIO_CARD_LINE_HEIGHT +
    (hasFooter ? RADIO_CARD_FOOTER_MARGIN + RADIO_CARD_BADGE_HEIGHT : 0) +
    (dialBelowBadges ? RADIO_CARD_BADGE_HEIGHT : 0) +
    Math.max(0, dialLines.length - 1) * RADIO_CARD_LINE_HEIGHT;
  return {
    width: innerWidth + RADIO_CARD_PAD * 2,
    height,
    lines: titleLines,
    context: headingLines,
    details,
    dialLines,
    dialBelowBadges,
    card,
  };
}
export function radioLabelMetrics(
  talkgroups: Talkgroup[],
  p: Project,
  layout: RadioLayout = "horizontal",
) {
  const chips = talkgroups.map((t) =>
    radioChip(t, p.view.showCommunicationModes),
  );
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
