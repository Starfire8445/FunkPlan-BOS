import { projectSettings } from "../domain/settings";
import { isCommandVehicle } from "../domain/ordering";
import { catalogTalkgroup } from "../domain/radio-display";
import { create } from "zustand";
import {
  assertStructure,
  blankProject,
  childrenOf,
  descendants,
  newNode,
  parentOf,
  removeNodes,
  uid,
  type OrganizationNode,
  type Project,
  type Talkgroup,
  type Template,
} from "../domain/model";
import { defaultSymbol } from "../domain/symbols";
import { exampleProject } from "../domain/example";
import {
  autoLayout,
  nodeSize,
  communicationLabelSize,
  verticalBranchGap,
} from "../domain/layout";
import {
  defaultPreferences,
  savePreferences,
  saveTemplates,
  type Preferences,
} from "../lib/db";

type Store = {
  project: Project;
  past: Project[];
  future: Project[];
  selected: string[];
  selectedComm: string | null;
  preferences: Preferences;
  templates: Template[];
  hydrated: boolean;
  saveState: string;
  toast: string;
  layoutVersion: number;
  offlineReady: boolean;
  updateReady: boolean;
  communicationDraftSource: string | null;
  commit: (edit: (p: Project) => void, relayout?: boolean) => void;
  load: (p: Project) => void;
  newProject: (sample?: boolean) => void;
  undo: () => void;
  redo: () => void;
  select: (ids: string[]) => void;
  selectComm: (id: string | null) => void;
  addNode: (
    kind?: OrganizationNode["kind"],
    parent?: string,
    placement?: "main" | "left" | "right",
  ) => void;
  duplicate: (ids?: string[]) => void;
  deleteSelected: () => void;
  reparent: (
    id: string,
    parent: string,
    placement: "main" | "left" | "right",
  ) => void;
  addCommunication: (source?: string, target?: string) => void;
  assignTalk: (t: Talkgroup) => void;
  preferencesEdit: (edit: (p: Preferences) => void) => void;
  templatesEdit: (edit: (templates: Template[]) => void) => void;
  syncSettings: () => void;
  addDispatch: (parent: string) => void;
  notify: (message: string) => void;
};
function synchronized(p: Project, prefs: Preferences): Preferences {
  const settings = projectSettings(p);
  return JSON.stringify(settings) === JSON.stringify(prefs.settings)
    ? prefs
    : { ...prefs, settings };
}
function persistSettings(before: Preferences, after: Preferences) {
  if (before !== after)
    void savePreferences(after).catch(() =>
      useStore
        .getState()
        .notify("Vorgaben konnten nicht lokal gespeichert werden."),
    );
}
function initialized(p: Project) {
  p.positions = autoLayout(p);
  return p;
}
export const useStore = create<Store>((set, get) => ({
  project: initialized(exampleProject()),
  past: [],
  future: [],
  selected: [],
  selectedComm: null,
  preferences: defaultPreferences(),
  templates: [],
  hydrated: false,
  saveState: "Wird geladen …",
  toast: "",
  layoutVersion: 0,
  offlineReady: false,
  updateReady: false,
  communicationDraftSource: null,
  notify: (message) => {
    set({ toast: message });
    setTimeout(() => {
      if (get().toast === message) set({ toast: "" });
    }, 6000);
  },
  commit: (edit, relayout = false) => {
    const state = get();
    const p = structuredClone(state.project);
    try {
      edit(p);
      assertStructure(p);
      const sizeChanged = p.nodes.some((n) => {
        const before = state.project.nodes.find((a) => a.id === n.id);
        if (!before) return true;
        const a = nodeSize(before, state.project),
          b = nodeSize(n, p);
        return a.width !== b.width || a.height !== b.height;
      });
      const commandChanged = p.nodes.some((n) => {
        const before = state.project.nodes.find((a) => a.id === n.id);
        return before && isCommandVehicle(before) !== isCommandVehicle(n);
      });
      const sources = new Set(
        [...state.project.communications, ...p.communications]
          .filter((c) => !c.additional)
          .map((c) => c.sourceId),
      );
      const radioSizeChanged = [...sources].some((source) => {
        const a = communicationLabelSize(state.project, source),
          b = communicationLabelSize(p, source);
        return (
          a.width !== b.width ||
          a.height !== b.height ||
          a.junctionTail !== b.junctionTail ||
          verticalBranchGap(state.project, source) !==
            verticalBranchGap(p, source)
        );
      });
      if (
        relayout ||
        commandChanged ||
        sizeChanged ||
        radioSizeChanged ||
        p.view.compactLayout !== state.project.view.compactLayout
      )
        p.positions = autoLayout(p, undefined, true);
      p.metadata.modified = new Date().toISOString();
    } catch (e) {
      get().notify((e as Error).message);
      return;
    }
    const preferences = synchronized(p, state.preferences);
    set({
      project: p,
      preferences,
      past: [...state.past.slice(-79), state.project],
      future: [],
      saveState: "Änderungen werden gespeichert …",
      ...(relayout ? { layoutVersion: state.layoutVersion + 1 } : {}),
    });
    persistSettings(state.preferences, preferences);
  },
  load: (p) => {
    const copy = structuredClone(p);
    const before = get().preferences;
    const localEntries = new Map(
      before.entries.map((entry) => [entry.id, entry]),
    );
    let restoredDetails = false;
    for (const talk of [
      ...copy.communications.flatMap((c) => c.talkgroups),
      ...copy.nodes.flatMap((n) => n.internalTalkgroups),
    ]) {
      if (talk.cardDetails || !talk.catalogId) continue;
      const entry = localEntries.get(talk.catalogId);
      if (entry?.mode !== talk.mode || entry.name !== talk.name) continue;
      const recorded = catalogTalkgroup(entry);
      if (!recorded.cardDetails) continue;
      talk.cardDetails = recorded.cardDetails;
      talk.quickDial ??= recorded.quickDial;
      restoredDetails = true;
    }
    if (restoredDetails || copy.nodes.some((n) => !copy.positions[n.id]))
      copy.positions = autoLayout(copy, undefined, true);
    const preferences = synchronized(copy, before);
    set((s) => ({
      project: copy,
      preferences,
      past: [],
      future: [],
      selected: [],
      selectedComm: null,
      layoutVersion: s.layoutVersion + 1,
      saveState: "Änderungen werden gespeichert …",
    }));
    persistSettings(before, preferences);
  },
  newProject: (sample) =>
    get().load(
      sample
        ? initialized(exampleProject())
        : blankProject(get().preferences.settings),
    ),
  undo: () => {
    const { past, project, future } = get();
    if (!past.length) return;
    const before = get().preferences,
      preferences = synchronized(past[past.length - 1], before);
    set({
      project: past[past.length - 1],
      preferences,
      past: past.slice(0, -1),
      future: [project, ...future],
      selected: [],
      selectedComm: null,
    });
    persistSettings(before, preferences);
  },
  redo: () => {
    const { future, project, past } = get();
    if (!future.length) return;
    const before = get().preferences,
      preferences = synchronized(future[0], before);
    set({
      project: future[0],
      preferences,
      past: [...past, project],
      future: future.slice(1),
      selected: [],
      selectedComm: null,
    });
    persistSettings(before, preferences);
  },
  syncSettings: () => {
    const s = get(),
      preferences = synchronized(s.project, s.preferences);
    set({ preferences });
    persistSettings(s.preferences, preferences);
  },
  addDispatch: (id) => {
    const s = get(),
      parent = parentOf(s.project, id),
      existing = s.project.nodes.find(
        (n) => n.id === parent?.parentId && n.kind === "Leitstelle",
      );
    if (existing) {
      s.select([existing.id]);
      return;
    }
    const n = newNode("Leitstelle");
    n.symbolId = defaultSymbol("Leitstelle");
    s.commit((p) => {
      p.nodes.push(n);
      const old = parentOf(p, id);
      if (old) old.childId = n.id;
      p.hierarchy.push({
        id: uid(),
        parentId: n.id,
        childId: id,
        placement: "main",
        order: p.hierarchy.length,
      });
    }, true);
    get().select([n.id]);
  },
  select: (selected) => set({ selected, selectedComm: null }),
  selectComm: (selectedComm) => set({ selectedComm, selected: [] }),
  addNode: (kind = "Einsatzabschnitt", parent, placement = "main") => {
    const n = newNode(kind, kind === "Sonstiges" ? "Neues Element" : kind);
    n.symbolId = defaultSymbol(kind);
    const target = parent ?? get().selected[0];
    get().commit((p) => {
      if (kind === "Einsatzabschnitt" && target)
        n.number = String(
          Math.max(
            0,
            ...childrenOf(p, target).map((r) => {
              const child = p.nodes.find((a) => a.id === r.childId);
              return child?.kind === kind && /^\d+$/.test(child.number)
                ? Number(child.number)
                : 0;
            }),
          ) + 1,
        );
      p.nodes.push(n);
      if (target)
        p.hierarchy.push({
          id: uid(),
          parentId: target,
          childId: n.id,
          placement,
          order: p.hierarchy.length,
        });
    }, true);
    get().select([n.id]);
  },
  duplicate: (ids = get().selected) => {
    const mapping = new Map<string, string>();
    const p0 = get().project;
    const setIds = new Set(ids.flatMap((id) => descendants(p0, id)));
    for (const id of setIds) mapping.set(id, uid());
    if (!mapping.size) return;
    get().commit((p) => {
      for (const n of p0.nodes.filter((n) => setIds.has(n.id))) {
        const copy = structuredClone(n);
        copy.id = mapping.get(n.id)!;
        if (ids.includes(n.id)) copy.label += " (Kopie)";
        p.nodes.push(copy);
      }
      for (const r of p0.hierarchy.filter((r) => setIds.has(r.childId)))
        p.hierarchy.push({
          ...r,
          id: uid(),
          parentId: mapping.get(r.parentId) || r.parentId,
          childId: mapping.get(r.childId)!,
          order: r.order + 0.1,
        });
      for (const area of p0.areas) {
        if (area.nodeIds.length && area.nodeIds.every((id) => setIds.has(id)))
          p.areas.push({
            ...area,
            id: uid(),
            name: area.name + " (Kopie)",
            nodeIds: area.nodeIds.map((id) => mapping.get(id)!),
          });
      }
      for (const c of p0.communications) {
        if (setIds.has(c.sourceId)) {
          const targets = c.targetIds.filter((id) => setIds.has(id));
          if (targets.length)
            p.communications.push({
              ...structuredClone(c),
              waypoint: undefined,
              id: uid(),
              sourceId: mapping.get(c.sourceId)!,
              targetIds: targets.map((id) => mapping.get(id)!),
            });
        } else {
          const originals = c.targetIds.filter((id) => ids.includes(id));
          if (originals.length)
            p.communications
              .find((a) => a.id === c.id)!
              .targetIds.push(...originals.map((id) => mapping.get(id)!));
        }
      }
    }, true);
    get().select(ids.map((id) => mapping.get(id)!));
  },
  deleteSelected: () => {
    const state = get();
    if (state.selectedComm) {
      state.commit((p) => {
        p.communications = p.communications.filter(
          (c) => c.id !== state.selectedComm,
        );
      });
      state.selectComm(null);
      return;
    }
    const all = new Set(
      state.selected.flatMap((id) => descendants(state.project, id)),
    );
    if (!all.size) return;
    if (
      all.size >= 3 &&
      !window.confirm(
        `${all.size} Organisationselemente einschließlich ihrer Unterstellungen löschen? Rückgängig ist anschließend möglich.`,
      )
    )
      return;
    state.commit((p) => removeNodes(p, state.selected), true);
    state.select([]);
  },
  reparent: (id, parent, placement) =>
    get().commit((p) => {
      if (parent && descendants(p, id).includes(parent))
        throw new Error(
          "Ein Element kann keinem eigenen Unterelement unterstellt werden.",
        );
      p.hierarchy = p.hierarchy.filter((r) => r.childId !== id);
      if (parent)
        p.hierarchy.push({
          id: uid(),
          parentId: parent,
          childId: id,
          placement,
          order: p.hierarchy.length,
        });
    }, true),
  addCommunication: (source, target) => {
    const p0 = get().project;
    const from = source || get().selected[0] || p0.nodes[0]?.id;
    if (!target) {
      if (p0.nodes.length < 2) {
        get().notify(
          "Für eine Verbindung sind mindestens zwei Elemente erforderlich.",
        );
        return;
      }
      set({ communicationDraftSource: from || "" });
      return;
    }
    const to = target;
    if (!from || from === to) return;
    const existing = p0.communications.find(
      (c) => c.sourceId === from && c.targetIds.includes(to),
    );
    if (existing) {
      get().selectComm(existing.id);
      return;
    }
    const id = uid();
    get().commit((p) =>
      p.communications.push({
        id,
        sourceId: from,
        targetIds: [to],
        talkgroups: [],
        label: "Neue Kommunikation",
        additional: !p.hierarchy.some(
          (r) => r.parentId === from && r.childId === to,
        ),
      }),
    );
    get().selectComm(id);
  },
  assignTalk: (talk) => {
    const { selectedComm, selected } = get();
    if (!selectedComm && !selected.length) {
      get().notify("Zuerst eine Verbindung oder ein Element auswählen.");
      return;
    }
    get().commit((p) => {
      const groups = selectedComm
        ? p.communications.find((c) => c.id === selectedComm)?.talkgroups
        : p.nodes.find((n) => n.id === selected[0])?.internalTalkgroups;
      if (!groups) return;
      if (groups.length >= 3)
        throw new Error(
          "Pro Verbindung oder interner Kommunikation sind höchstens drei Rufgruppen möglich.",
        );
      if (!groups.some((g) => g.mode === talk.mode && g.name === talk.name))
        groups.push(talk);
    });
  },
  preferencesEdit: (edit) => {
    const preferences = structuredClone(get().preferences);
    edit(preferences);
    set({ preferences });
    void savePreferences(preferences).catch(() =>
      get().notify("Einstellungen konnten nicht lokal gespeichert werden."),
    );
  },
  templatesEdit: (edit) => {
    const templates = structuredClone(get().templates);
    edit(templates);
    set({ templates });
    void saveTemplates(templates).catch(() =>
      get().notify("Vorlagen konnten nicht lokal gespeichert werden."),
    );
  },
}));
