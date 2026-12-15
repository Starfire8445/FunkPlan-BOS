import { compareNodes } from "./ordering";
import { z } from "zod";

export const kinds = [
  "Leitstelle",
  "Einsatzleitung",
  "Technische Einsatzleitung",
  "Katastrophenschutzleitung",
  "Führungsstab",
  "Führungsgruppe",
  "Stabsstelle",
  "Fachberater",
  "Einsatzabschnitt",
  "Untereinsatzabschnitt",
  "Untereinsatzabschnittsleitung",
  "Einsatzabschnittsleitung",
  "Bereitschaft",
  "Abteilung",
  "Zug",
  "Gruppe",
  "Staffel",
  "Trupp",
  "Fahrzeug",
  "Bereitstellungsraum",
  "Kräftesammelstelle",
  "Externe Stelle",
  "Sonstiges",
] as const;
export const modes = [
  "TMO",
  "DMO",
  "TMOa",
  "Telefon",
  "Mobiltelefon",
  "Analogfunk",
  "Sonstige",
] as const;
export const uid = () => crypto.randomUUID();
export const DEFAULT_DOCUMENT_PURPOSE = "Fernmeldeskizze";
export const normalizeDocumentPurpose = (purpose: string) =>
  purpose === "Funkskizze" ? DEFAULT_DOCUMENT_PURPOSE : purpose;
const text = z.string().max(20000);
const identifier = z
  .string()
  .min(1)
  .max(256)
  .refine(
    (v) => !["__proto__", "constructor", "prototype"].includes(v),
    "Ungültige ID",
  );
export const fieldSchema = z.object({
  id: identifier,
  label: text,
  value: text,
  visible: z.boolean(),
  contact: z.boolean(),
});
export const talkSchema = z.object({
  mode: z.enum(modes),
  name: text,
  catalogId: text.optional(),
  quickDial: text.optional(),
  cardDetails: z
    .object({
      context: text,
      note: text,
      organizations: z.array(text),
      background: z
        .enum(["regional", "pool", "overregional", "general"])
        .optional(),
    })
    .optional(),
});
export const nodeSchema = z.object({
  id: identifier,
  kind: z.enum(kinds),
  label: text,
  number: text,
  commandVehicle: z.boolean().optional(),
  shortName: text,
  symbolId: text,
  callsign: text,
  organization: text,
  strength: text,
  strengthParts: z
    .object({
      leaders: z.number().int().min(0).max(9999),
      groupLeaders: z.number().int().min(0).max(9999),
      crew: z.number().int().min(0).max(9999),
    })
    .optional(),
  notes: text,
  tacticalText: text,
  fields: z.array(fieldSchema).max(100),
  showInfo: z.boolean(),
  keepEmptyFields: z.boolean(),
  infoPlacement: z.enum(["right", "bottom"]),
  childrenLayout: z.enum(["horizontal", "vertical"]),
  internalTalkgroups: z.array(talkSchema).max(3),
});
export const relationSchema = z.object({
  id: identifier,
  parentId: identifier,
  childId: identifier,
  placement: z.enum(["main", "left", "right"]),
  order: z.number().finite(),
});
export const pointSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
});
export const groupSchema = z.object({
  id: identifier,
  sourceId: identifier,
  targetIds: z.array(identifier).min(1).max(5000),
  talkgroups: z.array(talkSchema).max(3),
  label: text,
  additional: z.boolean(),
  waypoint: pointSchema.optional(),
});
export const symbolSchema = z.object({
  id: identifier,
  label: text,
  category: text,
  keywords: z.array(text),
  source: text,
  reference: text,
  license: text,
  svg: text.max(1024 * 1024),
});
export const viewSchema = z.object({
  showTalkgroups: z.boolean(),
  coloredRadioBackgrounds: z.boolean().default(true),
  showCommunicationModes: z.boolean().default(false),
  compactLayout: z.boolean().default(true),
  showInfo: z.boolean(),
  showContacts: z.boolean(),
  showCallsigns: z.boolean(),
  showStrength: z.boolean(),
  showNotes: z.boolean(),
  showAdditional: z.boolean(),
  showLegend: z.boolean(),
  grid: z.boolean(),
  snap: z.boolean(),
  pageBoundary: z.boolean(),
  mode: z.enum(["radio", "organization"]),
});
export const printSchema = z.object({
  paper: z.enum(["A4", "A3", "A2", "A1", "A0"]),
  orientation: z.enum(["landscape", "portrait"]),
  scaleMode: z.enum(["fit", "manual"]),
  scale: z.number().positive().max(100),
  frame: z.boolean(),
  legend: z.boolean(),
});
export const metadataSchema = z.object({
  title: text,
  purpose: text.transform(normalizeDocumentPurpose),
  location: text,
  service: text,
  author: text,
  planNumber: text,
  revision: text,
  status: text,
  created: text,
  modified: text,
  logo: text,
});
export const LAYOUT_REVISION = 10;
export const areaSchema = z.object({
  id: identifier,
  name: text,
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  nodeIds: z.array(identifier).max(5000),
});
export const projectSchema = z.object({
  format: z.literal("FunkPlanBOS"),
  version: z.literal(1),
  layoutRevision: z.number().int().min(0).default(0),
  id: identifier,
  metadata: metadataSchema,
  nodes: z.array(nodeSchema).max(5000),
  hierarchy: z.array(relationSchema).max(5000),
  communications: z.array(groupSchema).max(10000),
  positions: z.record(
    identifier,
    z.object({
      x: z.number().finite(),
      y: z.number().finite(),
      fixed: z.boolean(),
      manual: z.boolean().optional(),
    }),
  ),
  view: viewSchema,
  print: printSchema,
  ownSymbols: z.array(symbolSchema).max(1000),
  areas: z.array(areaSchema).max(1000).default([]),
});
export const catalogEntrySchema = z.object({
  id: text,
  name: text,
  mode: z.enum(modes),
  category: text,
  region: text,
  organization: text,
  quickDial: text,
  source: text,
  note: text,
  own: z.boolean(),
  displayName: text.optional(),
  aliases: z.array(text).optional(),
  organizations: z.array(text).optional(),
  regions: z.array(text).optional(),
});
export const catalogSchema = z.object({
  format: z.literal("FunkPlanBOS-Talkgroups"),
  version: z.literal(1),
  title: text,
  updated: text,
  entries: z.array(catalogEntrySchema).max(20000),
});
export type OrganizationNode = z.infer<typeof nodeSchema>;
export type HierarchyRelation = z.infer<typeof relationSchema>;
export type CommunicationGroup = z.infer<typeof groupSchema>;
export type Talkgroup = z.infer<typeof talkSchema>;
export type SymbolDefinition = z.infer<typeof symbolSchema>;
export type Project = z.infer<typeof projectSchema>;
export type ContactField = z.infer<typeof fieldSchema>;
export type TalkgroupCatalog = z.infer<typeof catalogSchema>;
export type CatalogEntry = z.infer<typeof catalogEntrySchema>;
export type ProjectMetadata = z.infer<typeof metadataSchema>;
export type PrintSettings = z.infer<typeof printSchema>;
export type LayoutSettings = { horizontalGap: number; verticalGap: number };
export type NodePosition = Project["positions"][string];
export type Template = {
  id: string;
  name: string;
  project: Project;
  updated: string;
};
export type ApplicationSettings = {
  service: string;
  author: string;
  logo: string;
  paper: PrintSettings["paper"];
  orientation: PrintSettings["orientation"];
  view?: Project["view"];
  purpose?: string;
  revision?: string;
  status?: string;
  planNumber?: string;
};
export const defaultSettings: ApplicationSettings = {
  service: "",
  author: "",
  logo: "",
  paper: "A4",
  orientation: "landscape",
};

export function newNode(
  kind: OrganizationNode["kind"] = "Einsatzabschnitt",
  label: string = kind,
): OrganizationNode {
  return {
    id: uid(),
    kind,
    label,
    number: "",
    shortName: "",
    symbolId: "",
    callsign: "",
    organization: "",
    strength: "",
    notes: "",
    tacticalText: "",
    fields: [],
    showInfo: true,
    keepEmptyFields: false,
    infoPlacement: "right",
    childrenLayout: "horizontal",
    internalTalkgroups: [],
  };
}
export function blankProject(settings = defaultSettings): Project {
  const date = new Date().toISOString();
  return {
    format: "FunkPlanBOS",
    version: 1,
    layoutRevision: LAYOUT_REVISION,
    id: uid(),
    metadata: {
      title: "Neue Einsatzplanung",
      purpose: normalizeDocumentPurpose(
        settings.purpose || DEFAULT_DOCUMENT_PURPOSE,
      ),
      location: "",
      service: settings.service,
      author: settings.author,
      planNumber: settings.planNumber || "",
      revision: settings.revision || "1.0",
      status: settings.status || "Entwurf",
      created: date,
      modified: date,
      logo: settings.logo,
    },
    nodes: [],
    hierarchy: [],
    communications: [],
    positions: {},
    ownSymbols: [],
    areas: [],
    view: settings.view
      ? structuredClone(settings.view)
      : {
          showTalkgroups: true,
          coloredRadioBackgrounds: true,
          showCommunicationModes: false,
          compactLayout: true,
          showInfo: true,
          showContacts: true,
          showCallsigns: true,
          showStrength: true,
          showNotes: false,
          showAdditional: true,
          showLegend: false,
          grid: true,
          snap: false,
          pageBoundary: false,
          mode: "radio",
        },
    print: {
      paper: settings.paper,
      orientation: settings.orientation,
      scaleMode: "fit",
      scale: 1,
      frame: true,
      legend: false,
    },
  };
}
export const parentOf = (p: Project, id: string) =>
  p.hierarchy.find((r) => r.childId === id);
export const childrenOf = (p: Project, id: string) =>
  p.hierarchy
    .filter((r) => r.parentId === id)
    .sort((a, b) => {
      const x = p.nodes.find((n) => n.id === a.childId),
        y = p.nodes.find((n) => n.id === b.childId);
      return (x && y ? compareNodes(x, y) : 0) || a.order - b.order;
    });
export function descendants(p: Project, id: string): string[] {
  const seen = new Set<string>();
  const queue = [id];
  while (queue.length) {
    const current = queue.pop()!;
    if (seen.has(current)) continue;
    seen.add(current);
    queue.push(...childrenOf(p, current).map((r) => r.childId));
  }
  return [...seen];
}
export function assertStructure(p: Project) {
  const ids = new Set(p.nodes.map((n) => n.id));
  if (ids.size !== p.nodes.length)
    throw new Error("Doppelte Element-IDs in der Projektdatei.");
  const parents = new Map<string, string>();
  for (const r of p.hierarchy) {
    if (!ids.has(r.parentId) || !ids.has(r.childId))
      throw new Error("Eine Unterstellung verweist auf ein fehlendes Element.");
    if (parents.has(r.childId))
      throw new Error(
        "Ein Element darf nur eine organisatorische Unterstellung besitzen.",
      );
    parents.set(r.childId, r.parentId);
  }
  for (const id of ids) {
    const seen = new Set<string>();
    let current: string | undefined = id;
    while (current) {
      if (seen.has(current))
        throw new Error("Zyklische Unterstellung erkannt.");
      seen.add(current);
      current = parents.get(current);
    }
  }
  const areaIds = new Set<string>();
  for (const area of p.areas) {
    if (areaIds.has(area.id)) throw new Error("Doppelte Gruppenrahmen-ID.");
    areaIds.add(area.id);
    if (
      new Set(area.nodeIds).size !== area.nodeIds.length ||
      area.nodeIds.some((id) => !ids.has(id))
    )
      throw new Error("Ein Gruppenrahmen verweist auf ungültige Elemente.");
  }
  const commIds = new Set<string>();
  for (const c of p.communications) {
    if (commIds.has(c.id)) throw new Error("Doppelte Kommunikations-IDs.");
    commIds.add(c.id);
    if (!ids.has(c.sourceId) || c.targetIds.some((id) => !ids.has(id)))
      throw new Error("Eine Kommunikation verweist auf ein fehlendes Element.");
    if (
      c.targetIds.includes(c.sourceId) ||
      new Set(c.targetIds).size !== c.targetIds.length
    )
      throw new Error("Ungültige Ziele einer Kommunikationsgruppe.");
  }
}
export function removeNodes(p: Project, ids: string[]) {
  const remove = new Set(ids.flatMap((id) => descendants(p, id)));
  p.nodes = p.nodes.filter((n) => !remove.has(n.id));
  p.hierarchy = p.hierarchy.filter(
    (r) => !remove.has(r.parentId) && !remove.has(r.childId),
  );
  p.communications = p.communications
    .filter((c) => !remove.has(c.sourceId))
    .map((c) => ({
      ...c,
      targetIds: c.targetIds.filter((id) => !remove.has(id)),
    }))
    .filter((c) => c.targetIds.length);
  p.areas = p.areas
    .map((a) => ({ ...a, nodeIds: a.nodeIds.filter((id) => !remove.has(id)) }))
    .filter((a) => a.nodeIds.length);
  for (const id of remove) delete p.positions[id];
}
