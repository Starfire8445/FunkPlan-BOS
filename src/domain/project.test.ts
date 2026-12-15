import { beforeEach, describe, expect, it } from "vitest";
import {
  assertStructure,
  blankProject,
  newNode,
  removeNodes,
  uid,
  type Project,
} from "./model";
import { exampleProject } from "./example";
import { allSymbols, builtInSymbols } from "./symbols";
import { autoLayout, nodeSize } from "./layout";
import { mergeCatalog, baseCatalog } from "./catalog";
import { validateProject } from "./validation";
import { migrateProject, parseCatalog, parseProject } from "../lib/files";
import { sanitizeSvg } from "../lib/sanitize";
import {
  clearLocalData,
  loadPreferences,
  loadSession,
  loadTemplates,
  savePreferences,
  saveSession,
  saveTemplates,
} from "../lib/db";
import { buildScene } from "../render/scene";
import { renderDrawing, renderPrint } from "../render/print";
import { useStore } from "../state/store";
const sample = () => {
  const p = exampleProject();
  p.positions = autoLayout(p);
  return p;
};

describe("Portable Projekte und Modellvalidierung", () => {
  it("stellt alle Daten einschließlich Positionen, Kommunikation und eigener Symbole wieder her", () => {
    const p = sample();
    p.ownSymbols.push({
      id: "own-test",
      label: "Eigenes Zeichen",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="90" height="50"/></svg>',
      category: "Eigene",
      keywords: [],
      source: "Test",
      reference: "",
      license: "Eigene Rechte",
    });
    p.nodes[0].symbolId = "own-test";
    p.nodes[0].fields.push({
      id: uid(),
      label: "Übung & Hinweis",
      value: '<Text> "äöü"',
      visible: true,
      contact: false,
    });
    expect(parseProject(JSON.stringify(p))).toEqual(p);
  });
  it("erkennt fremde Formate und zukünftige Dateiversionen ohne stillen Datenverlust", () => {
    expect(() => migrateProject({ ...sample(), version: 99 })).toThrow(
      "nicht unterstützt",
    );
    expect(() => migrateProject({ ...sample(), format: "anders" })).toThrow(
      "kein FEplan",
    );
    expect(() => parseProject("{ nope")).toThrow("gültiges JSON");
  });
  it("weist beschädigte und unvollständige Dateien zurück", () => {
    expect(() => migrateProject({ ...sample(), nodes: [{}] })).toThrow(
      "unvollständig",
    );
  });
  it("verhindert Zyklen, doppelte Unterstellungen und doppelte Element-IDs", () => {
    const p = sample();
    const root = p.nodes[0].id,
      child = p.nodes[1].id;
    p.hierarchy.push({
      id: uid(),
      parentId: child,
      childId: root,
      placement: "main",
      order: 0,
    });
    expect(() => assertStructure(p)).toThrow("Zyklisch");
    p.hierarchy.pop();
    p.hierarchy.push({
      id: uid(),
      parentId: root,
      childId: child,
      placement: "left",
      order: 0,
    });
    expect(() => assertStructure(p)).toThrow("nur eine");
    p.hierarchy.pop();
    p.nodes.push(structuredClone(p.nodes[0]));
    expect(() => assertStructure(p)).toThrow("Doppelte");
  });
  it("verhindert fehlende Ziele, Selbstverbindungen und doppelte Kommunikationsziele", () => {
    const p = sample();
    p.communications[0].targetIds.push("missing");
    expect(() => assertStructure(p)).toThrow("fehlendes");
    p.communications[0].targetIds = [p.communications[0].sourceId];
    expect(() => assertStructure(p)).toThrow("Ungültige");
    p.communications[0].targetIds = [p.nodes[1].id, p.nodes[1].id];
    expect(() => assertStructure(p)).toThrow("Ungültige");
  });
  it("begrenzt eine Verbindung auf drei Kommunikationswege", () => {
    const p = sample();
    p.communications[0].talkgroups = Array.from({ length: 4 }, () => ({
      mode: "TMO" as const,
      name: "Test",
    }));
    expect(() => migrateProject(p)).toThrow("ungültige");
  });
  it("entfernt Unterstrukturen und bereinigt Mehrpunktbeziehungen", () => {
    const p = sample();
    const shared = p.communications.find((c) => c.targetIds.length === 3)!;
    const id = shared.targetIds[0];
    removeNodes(p, [id]);
    expect(shared.targetIds).toHaveLength(3); // vorherige Referenz darf nicht mutiert werden
    expect(
      p.communications.find((c) => c.id === shared.id)?.targetIds,
    ).toHaveLength(2);
    expect(p.nodes.some((n) => n.id === id)).toBe(false);
    expect(() => assertStructure(p)).not.toThrow();
  });
});

describe("Symbolimport und sichere SVG-Ausgabe", () => {
  it("entfernt Skripte, Handler, fremde Inhalte und externe Ressourcen", () => {
    const out = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><foreignObject><p>HTML</p></foreignObject><image href="https://example.com/track"/><use href="https://example.com/a.svg#x"/><rect style="fill:url(https://example.com)" fill="url(https://example.com)" width="10" height="10"/><animate attributeName="href" to="javascript:alert(1)"/></svg>',
    );
    expect(out).not.toMatch(
      /script|onload|foreignObject|https:\/\/example|animate|style=/,
    );
    expect(out).toContain("<rect");
  });
  it("erhält lokale Formen und ergänzt ein gültiges ViewBox", () => {
    expect(
      sanitizeSvg(
        '<svg width="120" height="60"><rect fill="#f00" width="100" height="50"/></svg>',
      ),
    ).toContain('viewBox="0 0 120 60"');
  });
  it("liefert alle 661 Originalzeichen mit Quellenmetadaten", () => {
    expect(builtInSymbols).toHaveLength(661);
    expect(new Set(builtInSymbols.map((s) => s.id)).size).toBe(661);
    expect(
      builtInSymbols.every(
        (s) => s.svg.includes("<svg") && !!s.source && !!s.license,
      ),
    ).toBe(true);
  });
  it("maskiert Benutzertext im SVG, ohne die sichtbaren Zeichen zu verändern", () => {
    const p = sample();
    p.nodes[0].label = '<script>alert("X")</script>';
    const svg = renderDrawing(buildScene(p, builtInSymbols));
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
  });
});

describe("Layout und gemeinsame Kommunikationsgruppen", () => {
  it("ordnet gemischte horizontale, vertikale und seitliche Teilbäume ohne Elementüberlagerung an", () => {
    const p = sample(),
      scene = buildScene(p, builtInSymbols);
    const findings = validateProject(
      p,
      builtInSymbols,
      baseCatalog.entries,
      scene,
    );
    expect(findings.filter((f) => f.id.startsWith("overlap-"))).toEqual([]);
    expect(
      findings.filter(
        (f) => f.id.startsWith("line-") || f.id.startsWith("label-overlap-"),
      ),
    ).toEqual([]);
    expect(p.hierarchy.some((r) => r.placement === "left")).toBe(true);
    expect(p.hierarchy.some((r) => r.placement === "right")).toBe(true);
  });
  it("erhält fixierte Positionen und trennt Position von Unterstellung", () => {
    const p = sample(),
      before = structuredClone(p.hierarchy);
    p.positions[p.nodes[2].id] = { x: -250, y: 170, fixed: true };
    const positions = autoLayout(p);
    expect(positions[p.nodes[2].id]).toEqual({ x: -250, y: 170, fixed: true });
    expect(p.hierarchy).toEqual(before);
  });
  it("vergrößert Informationsfelder und berücksichtigt sie im Layout", () => {
    const p = sample(),
      n = p.nodes[0],
      before = nodeSize(n, p);
    n.fields = Array.from({ length: 8 }, (_, i) => ({
      id: String(i),
      label: "Feld",
      value:
        "Eine lange mehrzeilige Information für einen schwierigen Anwendungsfall",
      visible: true,
      contact: false,
    }));
    expect(nodeSize(n, p).height).toBeGreaterThan(before.height);
    p.positions = autoLayout(p);
    expect(
      validateProject(
        p,
        builtInSymbols,
        [],
        buildScene(p, builtInSymbols),
      ).filter((f) => f.id.startsWith("overlap-")),
    ).toEqual([]);
  });
  it("erzeugt genau einen gemeinsamen Knoten für mehrere Empfänger", () => {
    const p = sample(),
      group = p.communications.find((c) => c.targetIds.length === 3)!,
      scene = buildScene(p, builtInSymbols);
    const routes = scene.routes.filter((r) => r.id === group.id);
    expect(routes).toHaveLength(1);
    expect(routes[0].targets).toHaveLength(3);
    expect(routes[0].label?.lines).toEqual(["MUSTER_FÜHRUNG"]);
    expect(
      scene.routes.some(
        (r) =>
          r.id.startsWith("h-") &&
          r.targets.some((id) => group.targetIds.includes(id)),
      ),
    ).toBe(false);
  });
  it("stellt drei Rufgruppen in einem Kommunikationsfeld dar", () => {
    const p = sample(),
      group = p.communications[0];
    group.talkgroups = [
      { mode: "TMO", name: "A" },
      { mode: "DMO", name: "B" },
      { mode: "Telefon", name: "C" },
    ];
    const r = buildScene(p, builtInSymbols).routes.find(
      (r) => r.id === group.id,
    )!;
    expect(r.label?.lines).toHaveLength(3);
    expect(r.label?.lines).toEqual(["A", "B", "C"]);
    p.view.showCommunicationModes = true;
    expect(
      buildScene(p, builtInSymbols).routes.find((r) => r.id === group.id)?.label
        ?.lines,
    ).toEqual(["TMO · A", "DMO · B", "Telefon · C"]);
  });
  it("blendet Kommunikation aus, ohne Fachinformationen zu löschen", () => {
    const p = sample(),
      before = JSON.stringify(p.communications);
    p.view.mode = "organization";
    expect(buildScene(p, builtInSymbols).routes.every((r) => !r.label)).toBe(
      true,
    );
    expect(JSON.stringify(p.communications)).toBe(before);
  });
});

describe("Katalogaktualisierung und Drucklayout", () => {
  it("aktualisiert anhand stabiler IDs und erhält eigene Einträge", () => {
    const base = baseCatalog.entries[0];
    const merged = mergeCatalog(
      [
        { ...base, note: "Alt" },
        { ...base, id: "own", own: true },
      ],
      [{ ...base, note: "Neu" }],
    );
    expect(merged).toHaveLength(2);
    expect(merged.find((t) => t.id === base.id)?.note).toBe("Neu");
    expect(merged.some((t) => t.id === "own")).toBe(true);
  });
  it("importiert CSV mit Kurzwahl, Region und eigenen Einträgen", () => {
    const c = parseCatalog(
      "name,mode,quickDial,region\nMUSTER,TMO,1234,Musterkreis",
      true,
    );
    expect(c.entries[0]).toMatchObject({
      name: "MUSTER",
      mode: "TMO",
      quickDial: "1234",
      own: true,
    });
  });
  for (const paper of ["A4", "A3", "A2", "A1", "A0"] as const)
    for (const orientation of ["portrait", "landscape"] as const)
      it(`erzeugt ${paper} ${orientation} ohne Beschnitt mit echtem SVG-Text`, () => {
        const p = sample();
        p.print.paper = paper;
        p.print.orientation = orientation;
        const result = renderPrint(p, buildScene(p, builtInSymbols));
        expect(result.clipped).toBe(false);
        expect(result.svg).toContain("<text");
        expect(result.svg).not.toContain("foreignObject");
        expect(result.svg).not.toContain("MUSTER-001");
        expect(result.svg).toContain("Feuerwehr Musterstadt");
        expect(result.width > result.height).toBe(orientation === "landscape");
      });
  it("meldet zu große manuelle Skalierung und empfiehlt lesbare Papierformate", () => {
    const p = sample();
    p.print.scaleMode = "manual";
    p.print.scale = 20;
    const result = renderPrint(p, buildScene(p, builtInSymbols));
    expect(result.clipped).toBe(true);
    expect(["A4", "A3", "A2", "A1", "A0"]).toContain(result.recommended);
  });
});

describe("IndexedDB und Editorzustand", () => {
  beforeEach(async () => {
    await clearLocalData();
    useStore.setState({
      project: sample(),
      past: [],
      future: [],
      selected: [],
      selectedComm: null,
    });
  });
  it("speichert und rekonstruiert eine vollständige Sitzung", async () => {
    const p = sample();
    await saveSession(p);
    expect(await loadSession()).toEqual(p);
  });
  it("speichert Favoriten und Vorlagen unabhängig vom Projekt", async () => {
    const prefs = await loadPreferences();
    prefs.favorites = [baseCatalog.entries[0].id];
    await savePreferences(prefs);
    const p = sample();
    await saveTemplates([
      { id: "template", name: "Vorlage", project: p, updated: "2026-12-07" },
    ]);
    expect((await loadPreferences()).favorites).toEqual(prefs.favorites);
    expect((await loadTemplates())[0].project).toEqual(p);
  });
  it("löscht alle lokalen Anwendungsdaten", async () => {
    await saveSession(sample());
    await saveTemplates([
      { id: "t", name: "T", project: sample(), updated: "" },
    ]);
    await clearLocalData();
    expect(await loadSession()).toBeUndefined();
    expect(await loadTemplates()).toEqual([]);
  });
  it("kann Änderungen rückgängig machen und wiederholen", () => {
    const before = useStore.getState().project.nodes[0].label;
    useStore.getState().commit((p) => {
      p.nodes[0].label = "Geändert";
    });
    useStore.getState().undo();
    expect(useStore.getState().project.nodes[0].label).toBe(before);
    useStore.getState().redo();
    expect(useStore.getState().project.nodes[0].label).toBe("Geändert");
  });
  it("dupliziert Teilstrukturen mit neuen IDs und eigenständiger Kommunikation", () => {
    const state = useStore.getState(),
      el = state.project.nodes[1];
    const count = state.project.nodes.length;
    state.select([el.id]);
    state.duplicate();
    const p = useStore.getState().project;
    expect(p.nodes.length).toBeGreaterThan(count);
    expect(new Set(p.nodes.map((n) => n.id)).size).toBe(p.nodes.length);
    expect(() => assertStructure(p)).not.toThrow();
    expect(
      p.communications.some(
        (c) => c.targetIds.length === 3 && c.sourceId !== el.id,
      ),
    ).toBe(true);
  });
  it("verändert beim Duplizieren weder den vorherigen Zustand noch die Undo-Historie", () => {
    const state = useStore.getState();
    const before = JSON.stringify(state.project);
    state.duplicate([state.project.nodes[1].id]);
    expect(JSON.stringify(state.project)).toBe(before);
    state.undo();
    expect(JSON.stringify(useStore.getState().project)).toBe(before);
  });
  it("erhält manuelle Positionen auch bei geänderten Informationsfeldgrößen", () => {
    const id = useStore.getState().project.nodes[0].id;
    useStore.getState().commit((p) => {
      p.positions[id] = { x: -180, y: 200, fixed: false, manual: true };
    });
    useStore.getState().commit((p) => {
      p.nodes[0].label =
        "Eine sehr lange Bezeichnung mit zusätzlichen Wörtern für den Zeilenumbruch";
    });
    expect(useStore.getState().project.positions[id]).toEqual({
      x: -180,
      y: 200,
      fixed: false,
      manual: true,
    });
  });
  it("verhindert eine zyklische Umhängung ohne Verlust des vorherigen Projekts", () => {
    const p = useStore.getState().project;
    useStore.getState().reparent(p.nodes[0].id, p.nodes[1].id, "main");
    expect(useStore.getState().project).toBe(p);
  });
});
