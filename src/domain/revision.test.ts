import { describe, expect, it } from "vitest";
import { baseCatalog } from "./catalog";
import { blankProject, newNode, uid } from "./model";
import { allSymbols, builtInSymbols, defaultSymbol } from "./symbols";
import { defaultBuilder, generateTacticalSymbol } from "./symbol-builder";
import { autoLayout, nodeSize, nodeMetrics } from "./layout";
import { nodeGraphic, buildScene } from "../render/scene";
import { renderPrint, sheetMetrics } from "../render/print";
import { parseSettings, migrateProject } from "../lib/files";
import { strengthText } from "./strength";
import { exampleProject } from "./example";
import { useStore } from "../state/store";

describe("Regionale TMO-Rufgruppen", () => {
  it("enthält die Basisgruppen aller 54 Gebiete mit der Kurzwahlsystematik aus dem Konzept", () => {
    expect(
      baseCatalog.entries.filter(
        (e) => e.category.startsWith("Regional ·") && e.name.endsWith("_Fw"),
      ),
    ).toHaveLength(54);
    expect(baseCatalog.entries.find((e) => e.name === "DU_Fw")).toMatchObject({
      quickDial: "2303",
      region: "Duisburg",
      displayName: "Duisburg · Feuerwehr",
    });
    expect(baseCatalog.entries.find((e) => e.name === "ME_BOS")).toMatchObject({
      quickDial: "4302",
      region: "Kreis Mettmann",
    });
    for (const suffix of ["Anruf", "BOS", "Fw", "RD", "HiOrg"])
      expect(baseCatalog.entries.some((e) => e.name === "DU_" + suffix)).toBe(
        true,
      );
  });
  it("enthält Duisburgs Pool bis DU_26 und erfindet keine lokalen Zusatzkontingente anderer Gebiete", () => {
    expect(baseCatalog.entries.find((e) => e.name === "DU_26")).toMatchObject({
      quickDial: "2326",
    });
    expect(baseCatalog.entries.some((e) => e.name === "DU_27")).toBe(false);
    expect(baseCatalog.entries.some((e) => e.name === "ME_26")).toBe(false);
    expect(baseCatalog.entries.some((e) => e.name === "D_20")).toBe(true);
    expect(new Set(baseCatalog.entries.map((e) => e.id)).size).toBe(
      baseCatalog.entries.length,
    );
  });
});

describe("Kompakte Elemente und taktische Grundauswahl", () => {
  it("verwendet dieselbe Grundbreite mit und ohne Zusatzinformationen und umrandet das Element vollständig", () => {
    const p = blankProject(),
      n = newNode("Einsatzleitung");
    n.symbolId = defaultSymbol(n.kind);
    p.nodes = [n];
    const compact = nodeSize(n, p);
    expect(compact.width).toBeLessThan(294);
    n.fields = [
      {
        id: uid(),
        label: "Telefon",
        value: "MUSTER",
        visible: true,
        contact: true,
      },
    ];
    expect(nodeSize(n, p).width).toBe(compact.width);
    const svg = nodeGraphic(
      n,
      p,
      new Map(allSymbols([]).map((s) => [s.id, s])),
    );
    expect(svg).toContain(
      'height="' +
        (nodeSize(n, p).height - 1) +
        '" fill="white" stroke="#344050"',
    );
    n.fields = [
      {
        id: uid(),
        label: "Ansprechpartner",
        value: "Eine lange Muster-Ansprechperson",
        visible: true,
        contact: true,
      },
    ];
    const contactRow = nodeMetrics(n, p).table[0];
    expect(contactRow.stacked).toBe(true);
    expect(contactRow.labels).toEqual(["Ansprechpartner"]);
    p.view.showContacts = false;
    expect(nodeSize(n, p).width).toBe(compact.width);
  });
  it("verwendet runde Stellen und eine gelbe, beschriftete Kräftesammelstelle", () => {
    const symbols = allSymbols([]);
    const staff = symbols.find((s) => s.id === defaultSymbol("Stabsstelle"))!;
    const assembly = symbols.find(
      (s) => s.id === defaultSymbol("Kräftesammelstelle"),
    )!;
    expect(staff.svg).toContain("<circle");
    expect(staff.svg).toContain("#fafa00");
    expect(assembly.svg).toContain(">KS</text>");
    expect(assembly.svg).toContain("#fafa00");
    expect(defaultSymbol("Staffel")).not.toBe(
      builtInSymbols.find((s) => s.reference === "C.1.1")?.id,
    );
  });
  it("berücksichtigt die Organisationsfarbe generischer Fahrzeuge", () => {
    const p = blankProject(),
      n = newNode("Fahrzeug");
    n.symbolId = defaultSymbol(n.kind);
    const symbols = new Map(allSymbols([]).map((s) => [s.id, s]));
    n.organization = "Feuerwehr";
    expect(nodeGraphic(n, p, symbols)).toContain('fill="#fa1919"');
    n.organization = "THW";
    expect(nodeGraphic(n, p, symbols)).toContain('fill="#0055cc"');
  });
  it("findet Feuerwehrfahrzeuge über ELW und WLF", () => {
    expect(
      builtInSymbols.some(
        (s) =>
          s.keywords.includes("ELW") && s.label.includes("Einsatzleitwagen"),
      ),
    ).toBe(true);
    expect(
      builtInSymbols.some(
        (s) => s.keywords.includes("WLF") && s.label.includes("Wechsellader"),
      ),
    ).toBe(true);
  });
  it("verringert die Abstände gegenüber der bisherigen großzügigen Anordnung", () => {
    const p = exampleProject();
    p.positions = autoLayout(p);
    const compact = buildScene(p, allSymbols([])).bounds;
    p.view.compactLayout = false;
    p.positions = autoLayout(p);
    const spacious = buildScene(p, allSymbols([])).bounds;
    expect(compact.width).toBeLessThan(spacious.width);
    expect(compact.height).toBeLessThan(spacious.height);
  });
});

describe("Mannschaftsstärke und Druckkopf", () => {
  it("berechnet vierteilige Stärke und unterstreicht die Summe als Vektorlinie", () => {
    const p = blankProject(),
      n = newNode();
    n.strengthParts = { leaders: 0, groupLeaders: 1, crew: 1 };
    expect(strengthText(n)).toBe("0/1/1/2");
    const svg = nodeGraphic(n, p, new Map());
    expect(svg).toContain("0/1/1/2");
    expect(svg).toContain('data-strength-total="true"');
  });
  it("zeigt die Kurzbezeichnung und legt Version, Bearbeitung und Stand oben ab, ohne untere Legende", () => {
    const p = exampleProject();
    p.metadata.author = "Musterbearbeitung";
    p.metadata.status = "Freigabe";
    p.positions = autoLayout(p);
    const scene = buildScene(p, allSymbols([])),
      print = renderPrint(p, scene);
    expect(
      scene.nodes.some((n) => n.svg.includes('data-symbol-caption="true"')),
    ).toBe(true);
    expect(print.svg).not.toContain("LEGENDE");
    expect(print.svg).not.toContain("Schriftfeld");
    const doc = new DOMParser().parseFromString(print.svg, "image/svg+xml");
    const author = [...doc.querySelectorAll("text")].find(
      (t) => t.textContent === "Musterbearbeitung",
    )!;
    expect(Number(author.getAttribute("y"))).toBeLessThan(50);
    expect(
      sheetMetrics(p, scene).area.y + sheetMetrics(p, scene).area.height,
    ).toBeCloseTo(print.height - 12);
  });
});

describe("Dateikompatibilität, Zeichengenerator und freie Kommunikation", () => {
  it("lädt portable Vorgaben mit Logo und Kopfzeilenfeldern und lehnt fremde Dateien ab", () => {
    const settings = {
      service: "Musterwehr",
      author: "Muster",
      logo: "",
      paper: "A4",
      orientation: "landscape",
      revision: "2",
      status: "Entwurf",
      purpose: "Funkskizze",
    };
    expect(
      parseSettings(
        JSON.stringify({
          format: "FunkPlanBOS-Settings",
          version: 1,
          settings,
        }),
      ),
    ).toEqual({ ...settings, purpose: "Fernmeldeskizze" });
    expect(() => parseSettings(JSON.stringify({ format: "anders" }))).toThrow(
      "gültige",
    );
  });
  it("erhält manuelle Positionen und Kontakte älterer Projektdateien beim Kompakt-Update", () => {
    const p = exampleProject();
    p.positions = autoLayout(p);
    const raw: any = structuredClone(p);
    delete raw.view.compactLayout;
    delete raw.view.showCommunicationModes;
    delete raw.view.coloredRadioBackgrounds;
    raw.metadata.purpose = "Funkskizze";
    raw.positions[raw.nodes[0].id] = { x: 7, y: 9, fixed: true };
    raw.nodes[0].strength = "0/1/1/2";
    const restored = migrateProject(raw);
    expect(restored.metadata.purpose).toBe("Fernmeldeskizze");
    expect(restored.view.compactLayout).toBe(true);
    expect(restored.view.showCommunicationModes).toBe(false);
    expect(restored.view.coloredRadioBackgrounds).toBe(true);
    expect(restored.positions[raw.nodes[0].id]).toEqual({
      x: 7,
      y: 9,
      fixed: true,
    });
    expect(restored.nodes[0].strengthParts).toEqual({
      leaders: 0,
      groupLeaders: 1,
      crew: 1,
    });
  });
  it("kombiniert echte Grundzeichen mit Farbe, Größenordnung, Zusatzzeichen und sicherer Beschriftung", () => {
    const extra = builtInSymbols.find((s) => s.reference === "4.9.1")!;
    const svg = generateTacticalSymbol(
      {
        ...defaultBuilder,
        base: "1.6",
        organization: "Führung",
        marker: "Zug",
        leadership: true,
        label: "<FB>",
        supplements: [extra.id],
      },
      builtInSymbols,
    );
    expect(svg).toContain("#fafa00");
    expect(svg).toContain("&lt;FB&gt;");
    expect(svg).not.toContain("<FB>");
    expect(svg).toContain("clip-path");
  });
  it("öffnet eine Auswahl statt ungefragt eine überlagerte Verbindung anzulegen", () => {
    const project = exampleProject();
    useStore.setState({
      project,
      selected: [],
      selectedComm: null,
      communicationDraftSource: null,
    });
    const count = project.communications.length;
    useStore.getState().addCommunication(project.nodes[0].id);
    expect(useStore.getState().communicationDraftSource).toBe(
      project.nodes[0].id,
    );
    expect(useStore.getState().project.communications).toHaveLength(count);
    const existing = project.communications[0];
    useStore
      .getState()
      .addCommunication(existing.sourceId, existing.targetIds[0]);
    expect(useStore.getState().selectedComm).toBe(existing.id);
    expect(useStore.getState().project.communications).toHaveLength(count);
  });
});
