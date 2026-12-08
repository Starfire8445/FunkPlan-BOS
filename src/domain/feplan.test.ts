import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { blankProject, childrenOf, newNode, uid } from "./model";
import { autoLayout } from "./layout";
import { isCommandVehicle } from "./ordering";
import { allSymbols, builtInSymbols, symbolByReference } from "./symbols";
import { matchesSymbol, symbolAliases } from "./symbol-search";
import { analogCatalog } from "./analog-catalog";
import { filterCatalog } from "./catalog";
import { useStore } from "../state/store";
import { defaultPreferences, loadPreferences } from "../lib/db";
import { applySettings, projectSettings } from "./settings";
import { parseSettings } from "../lib/files";

describe("Nummerierte Anordnung und Führungsfahrzeuge", () => {
  it("zieht ein nachträglich als ELW erkanntes Fahrzeug automatisch nach oben", () => {
    const p = blankProject(),
      root = newNode("Einsatzleitung"),
      first = newNode("Fahrzeug"),
      second = newNode("Fahrzeug");
    root.childrenLayout = "vertical";
    first.number = "1";
    second.number = "2";
    p.nodes.push(root, first, second);
    for (const [i, n] of [first, second].entries())
      p.hierarchy.push({
        id: uid(),
        parentId: root.id,
        childId: n.id,
        placement: "main",
        order: i,
      });
    p.positions = autoLayout(p);
    useStore.getState().load(p);
    expect(p.positions[first.id].y).toBeLessThan(p.positions[second.id].y);
    useStore.getState().commit((next) => {
      next.nodes.find((n) => n.id === second.id)!.symbolId =
        symbolByReference("C.2.2");
    });
    const next = useStore.getState().project;
    expect(next.positions[second.id].y).toBeLessThan(
      next.positions[first.id].y,
    );
    useStore.getState().undo();
    expect(useStore.getState().project).toEqual(p);
  });
  for (const direction of ["horizontal", "vertical"] as const)
    it(`sortiert numerisch und setzt das Führungsfahrzeug zuerst (${direction})`, () => {
      const p = blankProject(),
        root = newNode("Einsatzleitung");
      root.childrenLayout = direction;
      p.nodes.push(root);
      for (const number of ["10", "2", "1", ""]) {
        const n = newNode(number ? "Einsatzabschnitt" : "Fahrzeug");
        n.number = number;
        if (!number) n.symbolId = symbolByReference("C.2.2");
        p.nodes.push(n);
        p.hierarchy.push({
          id: uid(),
          parentId: root.id,
          childId: n.id,
          placement: "main",
          order: p.hierarchy.length,
        });
      }
      const ordered = childrenOf(p, root.id).map((r) =>
        p.nodes.find((n) => n.id === r.childId)!,
      );
      expect(ordered.map((n) => n.number)).toEqual(["", "1", "2", "10"]);
      const positions = autoLayout(p),
        axis = direction === "vertical" ? "y" : "x";
      expect(ordered.map((n) => positions[n.id][axis])).toEqual(
        ordered.map((n) => positions[n.id][axis]).sort((a, b) => a - b),
      );
      const command = ordered[0];
      expect(isCommandVehicle(command)).toBe(true);
      command.commandVehicle = false;
      expect(childrenOf(p, root.id).at(-1)?.childId).toBe(command.id);
    });
  it("erhält bei gleichen Nummern die bisherige Reihenfolge", () => {
    const p = blankProject(),
      root = newNode();
    p.nodes.push(root);
    for (let i = 0; i < 3; i++) {
      const n = newNode();
      n.number = "1";
      p.nodes.push(n);
      p.hierarchy.push({
        id: uid(),
        parentId: root.id,
        childId: n.id,
        placement: "main",
        order: 3 - i,
      });
    }
    expect(childrenOf(p, root.id).map((r) => r.childId)).toEqual(
      p.nodes
        .slice(1)
        .reverse()
        .map((n) => n.id),
    );
  });
  it("fügt eine Leitstelle oberhalb ein und erhält bestehende Beziehungen", () => {
    const p = blankProject(),
      root = newNode("Einsatzleitung"),
      child = newNode("Einsatzabschnitt");
    p.nodes.push(root, child);
    p.hierarchy.push({
      id: uid(),
      parentId: root.id,
      childId: child.id,
      placement: "main",
      order: 0,
    });
    useStore.getState().load(p);
    useStore.getState().addDispatch(root.id);
    const next = useStore.getState().project,
      dispatch = next.nodes.find((n) => n.kind === "Leitstelle")!;
    expect(childrenOf(next, dispatch.id)[0].childId).toBe(root.id);
    expect(childrenOf(next, root.id)[0].childId).toBe(child.id);
    useStore.getState().addDispatch(root.id);
    expect(useStore.getState().project.nodes).toHaveLength(3);
    useStore.getState().undo();
    expect(useStore.getState().project.nodes).toHaveLength(2);
  });
});

describe("Suchkürzel im gesamten Symbolkatalog", () => {
  it("findet übliche Fahrzeugkürzel und vermeidet RW-Treffer allein durch Feuerwehr", () => {
    const symbols = allSymbols([]);
    for (const query of [
      "RW",
      "WLF",
      "LF",
      "HLF",
      "ELW1",
      "LF20",
      "LF-KatS",
      "TSF-W",
      "DLA(K)23-12",
      "GW-L2",
      "BtKombi",
      "RTW",
      "LNA",
      "FGr WP",
    ]) {
      expect(
        symbols.filter((s) => matchesSymbol(s, query)).length,
        query,
      ).toBeGreaterThan(0);
    }
    const rw = symbols.filter((s) => matchesSymbol(s, "RW"));
    expect(rw.every((s) => s.label.includes("Rüstwagen"))).toBe(true);
    expect(symbols.filter((s) => matchesSymbol(s, "HLF"))[0].id).toBe(
      "preset-hlf",
    );
    expect(
      symbols
        .filter((s) => matchesSymbol(s, "Rettungswagen"))
        .some((s) => s.label === "RTW"),
    ).toBe(true);
  });
  it("dokumentiert die Prüfung aller 661 Originalzeichen mit reproduzierbaren Kürzeln", () => {
    const audit = readFileSync("docs/SYMBOL_SEARCH_AUDIT.csv", "utf8");
    expect(audit.trim().split("\n")).toHaveLength(662);
    for (const s of builtInSymbols) {
      expect(audit).toContain(
        '"' + s.reference + '";"' + s.label.replaceAll('"', '""') + '";',
      );
      for (const alias of symbolAliases(s))
        expect(matchesSymbol(s, alias), `${s.reference} / ${alias}`).toBe(true);
    }
  });
});

describe("Analoge BOS-Kanäle", () => {
  it("findet örtliche 4m-Zuordnungen aus 03/2013 ohne Regionsfilter", () => {
    const du = filterCatalog(analogCatalog, {
      mode: "Analogfunk",
      region: "",
      organization: "Feuerwehr",
      category: "",
      query: "Duisburg",
    });
    expect(du.map((e) => e.name).sort()).toEqual([
      "4m Kanal 467 G/U",
      "4m Kanal 496 G/U",
    ]);
    expect(
      analogCatalog.find((e) => e.id === "analog-4m-nrw-491")?.regions,
    ).toContain("Dortmund");
    expect(du.every((e) => e.source.includes("03.2013"))).toBe(true);
  });
  it("enthält das allgemeine 2m-Raster vollständig und ohne erfundene örtliche Zuweisung", () => {
    const two = analogCatalog.filter((e) => e.id.startsWith("analog-2m-"));
    expect(two).toHaveLength(117);
    expect(two[0].name).toBe("2m Kanal 01");
    expect(two.at(-1)?.name).toBe("2m Kanal 125");
    expect(
      two.every(
        (e) => e.region === "" && e.source.includes("Bundesnetzagentur"),
      ),
    ).toBe(true);
    expect(new Set(analogCatalog.map((e) => e.id)).size).toBe(
      analogCatalog.length,
    );
  });
});

describe("Gemeinsame Projektangaben und portable Vorgaben", () => {
  beforeEach(() =>
    useStore.setState({
      project: blankProject(),
      preferences: defaultPreferences(),
      past: [],
      future: [],
    }),
  );
  it("spiegelt Änderungen, Undo/Redo, Import und neue Projekte einschließlich lokaler Vorgaben", async () => {
    const store = useStore.getState();
    store.commit((p) => {
      p.metadata.service = "Feuerwehr Prüfstadt";
      p.metadata.author = "Muster";
      p.print.paper = "A3";
    });
    expect(useStore.getState().preferences.settings).toEqual(
      projectSettings(useStore.getState().project),
    );
    store.commit((p) =>
      applySettings(p, { service: "Andere Einheit", orientation: "portrait" }),
    );
    expect(useStore.getState().project.metadata.service).toBe("Andere Einheit");
    store.undo();
    expect(useStore.getState().preferences.settings.service).toBe(
      "Feuerwehr Prüfstadt",
    );
    store.redo();
    expect(useStore.getState().preferences.settings.service).toBe(
      "Andere Einheit",
    );
    store.newProject();
    expect(useStore.getState().project.metadata.service).toBe("Andere Einheit");
    expect(useStore.getState().project.print.paper).toBe("A3");
    const imported = blankProject();
    imported.metadata.service = "Importierte Einheit";
    store.load(imported);
    expect(useStore.getState().preferences.settings.service).toBe(
      "Importierte Einheit",
    );
    await expect
      .poll(async () => (await loadPreferences()).settings.service)
      .toBe("Importierte Einheit");
  });
  it("liest weiterhin alte Vorgabendateien und das neue FEplan-Format", () => {
    for (const format of ["FEplan-Settings", "FunkPlanBOS-Settings"]) {
      const settings = parseSettings(
        JSON.stringify({
          format,
          version: 1,
          settings: projectSettings(blankProject()),
        }),
      );
      expect(settings).toEqual(projectSettings(blankProject()));
    }
  });
});
