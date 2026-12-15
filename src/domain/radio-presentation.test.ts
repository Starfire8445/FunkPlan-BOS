import { describe, it, expect } from "vitest";
import { blankProject, newNode, uid } from "./model";
import { autoLayout, nodeMetrics, visibleRows } from "./layout";
import { buildScene, labelGraphic, nodeGraphic } from "../render/scene";
import { renderPrint } from "../render/print";
import { baseCatalog, distinctCatalog, matchingCatalogIds } from "./catalog";
import { useStore } from "../state/store";
import {
  catalogTalkgroup,
  digitalRadioCard,
  radioColors,
  radioPalette,
} from "./radio-display";
import { rectIntersects } from "../render/routing";

function branched(vertical = false) {
  const p = blankProject(),
    root = newNode("Einsatzleitung");
  root.childrenLayout = vertical ? "vertical" : "horizontal";
  p.nodes.push(root);
  for (let i = 0; i < 3; i++) {
    const n = newNode();
    p.nodes.push(n);
    p.hierarchy.push({
      id: uid(),
      parentId: root.id,
      childId: n.id,
      placement: "main",
      order: i,
    });
  }
  p.communications = [
    {
      id: uid(),
      sourceId: root.id,
      targetIds: p.nodes.slice(1).map((n) => n.id),
      talkgroups: [
        { mode: "TMO", name: "DU_Fw" },
        { mode: "DMO", name: "307_F*" },
      ],
      additional: false,
      label: "",
    },
  ];
  p.positions = autoLayout(p);
  return p;
}
describe("Gemeinsame Rufgruppen an der Verzweigung", () => {
  it("verwendet die Vorlagenfarben für verschiedene Gruppenarten", () => {
    expect(digitalRadioCard({ mode: "TMO", name: "DU_11" })).toMatchObject({
      fill: "#99cf53",
    });
    expect(
      digitalRadioCard({ mode: "TMO", name: "NRW_ZBV_9801" }),
    ).toMatchObject({
      fill: "#ce9ab4",
    });
    expect(
      digitalRadioCard({ mode: "TMOa", name: "OV_101_TMOa" }),
    ).toMatchObject({
      fill: "#d7d7d7",
    });
    expect(
      digitalRadioCard({ mode: "Analogfunk", name: "4m Kanal 467 G/U" }),
    ).toBeUndefined();
  });
  it("zeigt dokumentierte Zusatzangaben und zeichnet keine festen Kästchen für einen lageabhängigen Nutzerkreis", () => {
    expect(
      digitalRadioCard({ mode: "TMO", name: "TBZ_8256_NW" }),
    ).toMatchObject({
      note: "Vorab beantragen · Gebiet und Nutzerkreis lageabhängig",
      colors: [],
    });
    expect(digitalRadioCard({ mode: "DMO", name: "228_TBZ*" })).toMatchObject({
      note: "In NRW dauerhaft der Justiz zugewiesen",
      colors: [],
    });
    expect(digitalRadioCard({ mode: "DMO", name: "603_R*" })).toMatchObject({
      note: "Bevorrechtigte Nutzung",
      colors: ["#ffffff"],
    });
  });
  it("nimmt Zusätze eigener Katalogkarten in die Projektdatei auf und ergänzt ältere lokale Zuweisungen", () => {
    const p = branched(),
      entry = {
        ...baseCatalog.entries.find((e) => e.name === "DU_Fw")!,
        id: "local-radio",
        name: "Eigene Führung",
        displayName: "Übung Nord",
        note: "Eigene Angabe für die Einsatzplanung",
        organization: "Feuerwehr",
        organizations: ["Feuerwehr"],
        quickDial: "1001",
        own: true,
      };
    const talk = catalogTalkgroup(entry);
    const { cardDetails, ...old } = talk;
    p.communications[0].talkgroups = [old];
    const before = useStore.getState().preferences;
    useStore.setState({ preferences: { ...before, entries: [entry] } });
    useStore.getState().load(p);
    const stored = JSON.parse(JSON.stringify(useStore.getState().project));
    expect(stored.communications[0].talkgroups).toEqual([talk]);
    expect(
      digitalRadioCard(stored.communications[0].talkgroups[0]),
    ).toMatchObject({
      note: entry.note,
      colors: [radioPalette.fire],
    });
    useStore.setState({ preferences: before });
  });
  for (const vertical of [false, true])
    it(`bleibt eine Verbindung mit zwei Sechsecken passend zur Anordnung (${vertical ? "vertikal" : "horizontal"})`, () => {
      const p = branched(vertical),
        s = buildScene(p, []),
        r = s.routes[0],
        root = s.nodes[0],
        first = s.nodes[1],
        l = r.label!;
      expect(s.routes).toHaveLength(1);
      expect(r.targets).toHaveLength(3);
      expect(l.chips).toHaveLength(2);
      expect(l.x).toBe(root.x + root.width / 2);
      expect(l.y).toBe(
        vertical
          ? first.y + first.height / 2 + (l.height - l.chips![0].height) / 2
          : (root.y + root.height + first.y) / 2,
      );
      const doc = new DOMParser().parseFromString(
          `<svg>${labelGraphic(l)}</svg>`,
          "image/svg+xml",
        ),
        chips = [...doc.querySelectorAll("[data-radio-chip]")];
      expect(chips).toHaveLength(2);
      const texts = chips.map((c) =>
        c.querySelector("[data-radio-name] text")!,
      );
      if (vertical) {
        expect(texts[0].getAttribute("x")).toBe(texts[1].getAttribute("x"));
        expect(Number(texts[0].getAttribute("y"))).toBeLessThan(
          Number(texts[1].getAttribute("y")),
        );
        expect(Number(chips[0].getAttribute("data-radio-center-y"))).toBe(
          first.y + first.height / 2,
        );
      } else {
        expect(chips[0].getAttribute("data-radio-center-y")).toBe(
          chips[1].getAttribute("data-radio-center-y"),
        );
        expect(Number(texts[0].getAttribute("x"))).toBeLessThan(
          Number(texts[1].getAttribute("x")),
        );
      }
      expect(texts.map((t) => t.textContent)).toEqual(["DU_Fw", "307_F*"]);
      expect(doc.querySelector("[data-radio-bridge]")).not.toBeNull();
      for (const n of s.nodes)
        expect(
          rectIntersects(
            {
              x: l.x - l.width / 2,
              y: l.y - l.height / 2,
              width: l.width,
              height: l.height,
            },
            n,
          ),
        ).toBe(false);
    });
  it("stapelt drei Rufgruppen auf einer geraden Einzellinie bei waagerechter Unterelement-Anordnung", () => {
    const p = branched();
    p.nodes = p.nodes.slice(0, 2);
    p.hierarchy = p.hierarchy.slice(0, 1);
    const group = p.communications[0];
    group.targetIds = [p.nodes[1].id];
    group.talkgroups.push({ mode: "DMO", name: "403_K*" });
    p.positions = autoLayout(p);

    const scene = buildScene(p, []);
    const route = scene.routes[0];
    const [start, end] = route.paths[0];
    expect(route.paths[0]).toHaveLength(2);
    expect(start.x).toBe(end.x);
    expect(route.label?.layout).toBe("vertical");
    const label = route.label!;
    expect(label.y - label.height / 2).toBeGreaterThan(start.y);
    expect(label.y + label.height / 2).toBeLessThan(end.y);
    const print = new DOMParser().parseFromString(
      renderPrint(p, scene).svg,
      "image/svg+xml",
    );
    const cards = [...print.querySelectorAll("[data-radio-chip]")];
    expect(cards.map((card) => card.textContent)).toEqual([
      "DU_Fw",
      "307_F*",
      "403_K*",
    ]);
    expect(
      new Set(
        cards.map((card) => card.querySelector("text")?.getAttribute("x")),
      ).size,
    ).toBe(1);
  });
  for (const layout of ["vertical", "horizontal"] as const) {
    for (const manual of [false, true]) {
      it(`folgt der ${layout}en freien Verbindung${manual ? " mit Wegpunkt" : ""}`, () => {
        const p = branched(true);
        const [source, target] = p.nodes;
        p.nodes = [source, target];
        p.hierarchy = [];
        p.positions = {
          [source.id]: { x: 0, y: 0, fixed: true },
          [target.id]: {
            x: layout === "vertical" ? 0 : 680,
            y: layout === "vertical" ? 460 : 0,
            fixed: true,
          },
        };
        const group = p.communications[0];
        group.targetIds = [target.id];
        group.additional = true;
        if (manual)
          group.waypoint =
            layout === "vertical" ? { x: 140, y: 310 } : { x: 480, y: 80 };

        const route = buildScene(p, []).routes[0];
        expect(route.label?.layout).toBe(layout);
        if (manual) {
          expect(route.handle).toEqual(group.waypoint);
          expect(route.paths[0].at(-1)).toEqual(group.waypoint);
          expect(route.paths[1][0]).toEqual(group.waypoint);
        }
      });
    }
  }
  it("berechnet den Platz beim nachträglichen Zuweisen weiterer Rufgruppen neu", () => {
    const p = branched(true),
      id = p.communications[0].id;
    useStore.setState({
      project: p,
      selected: [],
      selectedComm: id,
      past: [],
      future: [],
    });
    useStore
      .getState()
      .assignTalk({ mode: "TMO", name: "MUSTER_FÜHRUNG_NACHRÜCKENDE_KRÄFTE" });
    const next = useStore.getState().project,
      s = buildScene(next, []),
      r = s.routes[0],
      root = s.nodes[0],
      first = s.nodes[1];
    expect(r.label?.chips).toHaveLength(3);
    expect(r.label?.x).toBe(root.x + root.width / 2);
    expect(r.label!.y - (r.label!.height - r.label!.chips![0].height) / 2).toBe(
      first.y + first.height / 2,
    );
    expect(next.positions[first.id].x).toBe(p.positions[first.id].x);
    useStore.getState().undo();
    expect(useStore.getState().project).toEqual(p);
  });
  it("übernimmt die Farbfolgen der Taschenkarte und lässt unbekannte Einträge neutral", () => {
    expect(radioColors({ name: "DU_Fw", mode: "TMO" })).toEqual([
      radioPalette.fire,
      radioPalette.rescue,
      radioPalette.civil,
      radioPalette.thw,
    ]);
    expect(radioColors({ name: "NRW_RTZ_9701", mode: "TMO" })).toEqual([
      radioPalette.fire,
      radioPalette.rescue,
      radioPalette.civil,
      radioPalette.police,
      radioPalette.municipal,
    ]);
    expect(radioColors({ name: "307_F*", mode: "DMO" })).toEqual([
      radioPalette.fire,
    ]);
    expect(
      radioColors({ name: "Eigene freie Rufgruppe", mode: "TMO" }),
    ).toEqual([]);
  });
});
describe("Optionale Angaben und Druckkopf", () => {
  it("blendet eine leere Organisation auch bei aktivierten Ausfüllfeldern aus", () => {
    const p = blankProject(),
      n = newNode();
    n.organization = "  ";
    n.keepEmptyFields = true;
    expect(visibleRows(n, p).some((r) => r.label === "Organisation")).toBe(
      false,
    );
  });
  it("zeichnet interne Rufgruppen nur in der seitlichen Informationstabelle", () => {
    const p = blankProject(),
      n = newNode();
    n.internalTalkgroups = [
      { mode: "DMO", name: "307_F*" },
      { mode: "DMO", name: "403_K*" },
    ];
    const m = nodeMetrics(n, p),
      svg = nodeGraphic(n, p, new Map());
    expect(m.side).toBe(true);
    expect(m.table.find((r) => r.label === "Intern")?.values).toEqual([
      "307_F*",
      "403_K*",
    ]);
    expect(svg).not.toContain(">Intern:<");
    expect(m.tableX).toBeGreaterThan(m.symbolX + 82);
    p.view.showCommunicationModes = true;
    expect(visibleRows(n, p).find((r) => r.label === "Intern")?.value).toBe(
      "DMO · 307_F*\nDMO · 403_K*",
    );
    p.view.showTalkgroups = false;
    expect(visibleRows(n, p).some((r) => r.label === "Intern")).toBe(false);
  });
  it("setzt Beschriftung und Werte des Metadatenblocks rechtsbündig und zentriert das linke Kopfteil am Logo", () => {
    const p = blankProject();
    p.metadata.logo = "data:image/png;base64,AA==";
    p.metadata.author = "Musterfrau";
    const out = renderPrint(p, buildScene(p, [])),
      doc = new DOMParser().parseFromString(out.svg, "image/svg+xml");
    for (const t of doc.querySelectorAll("[data-header-metadata] text"))
      expect(t.getAttribute("text-anchor")).toBe("end");
    const author = [...doc.querySelectorAll("text")].find(
      (t) => t.textContent === "Musterfrau",
    )!;
    expect(Number(author.getAttribute("x"))).toBe(out.width - 12);
    expect(
      doc
        .querySelector("[data-header-logo]")
        ?.getAttribute("preserveAspectRatio"),
    ).toBe("xMinYMid meet");
  });
  it("legt den Gruppenrand knapp unter die benachbarte Querleitung", () => {
    const p = branched(),
      ids = p.nodes.slice(1).map((n) => n.id);
    p.communications[0].talkgroups = [{ mode: "Telefon", name: "123" }];
    p.positions = autoLayout(p);
    for (const id of ids) p.positions[id].y -= 8;
    p.areas = [
      { id: uid(), name: "Abschnitte", color: "#3974a8", nodeIds: ids },
    ];
    const s = buildScene(p, []),
      bus = s.routes[0].label!.y;
    expect(s.areas[0].y - bus).toBeCloseTo(3);
  });
});
describe("Ergänzte Objektfunkgruppen und lokale Dubletten", () => {
  it("führt die Objektfunkgruppen ohne Stern mit den richtigen Kurzwahlen", () => {
    for (const n of [382, 383, 385, 386])
      expect(
        baseCatalog.entries.find(
          (e) => e.quickDial === String(n) && e.mode === "DMO",
        )?.name,
      ).toBe(`${n}_OV_${n - 380}`);
  });
  it("bevorzugt den Standardnamen, erhält eigene Einträge und deren Favoriten-IDs", () => {
    const standard = baseCatalog.entries.find((e) => e.name === "DU_Fw")!,
      own = { ...standard, id: "own-du-fw", name: "DU_FW", own: true };
    const before = JSON.stringify(own),
      entries = [own, standard],
      display = distinctCatalog(entries);
    expect(display).toHaveLength(1);
    expect(display[0].id).toBe(standard.id);
    expect(matchingCatalogIds(entries, display[0])).toEqual([
      "own-du-fw",
      standard.id,
    ]);
    expect(JSON.stringify(own)).toBe(before);
  });
});
