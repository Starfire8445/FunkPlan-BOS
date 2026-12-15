import { describe, it, expect } from "vitest";
import regions from "../assets/regions-nrw.json";
import { baseCatalog, filterCatalog } from "./catalog";
import { blankProject, newNode, uid, removeNodes } from "./model";
import { visibleRows } from "./layout";
import { buildScene } from "../render/scene";
import { renderPrint } from "../render/print";
import { parseProject, migrateProject } from "../lib/files";
import { crossesRect, rectIntersects } from "../render/routing";

describe("Rufgruppenfilter nach Konzept und Taschenkarte", () => {
  it("findet Duisburgs Orts- und Poolgruppen mit Organisation Feuerwehr", () => {
    const found = filterCatalog(baseCatalog.entries, {
      mode: "TMO",
      region: "Duisburg",
      organization: "Feuerwehr",
    }).map((e) => e.name);
    for (const name of [
      "DU_Anruf",
      "DU_BOS",
      "DU_Fw",
      "DU_10",
      "DU_11",
      "DU_26",
    ])
      expect(found).toContain(name);
    expect(found).not.toContain("D_Fw");
  });
  it("ordnet gemeinsame Polizeileitstellen den betroffenen Städten zu", () => {
    expect(
      filterCatalog(baseCatalog.entries, {
        mode: "TMO",
        region: "Mülheim an der Ruhr",
        organization: "Polizei",
      }).some((e) => e.name === "E_Anruf_Pol"),
    ).toBe(true);
    expect(
      filterCatalog(baseCatalog.entries, {
        mode: "TMO",
        region: "Duisburg",
        organization: "Polizei",
      }).some((e) => e.name === "DU_Anruf_Pol" && e.quickDial === "7211"),
    ).toBe(true);
  });
  it("bietet für alle 54 Gebiete ortsbezogene Poolgrundkontingente an", () => {
    for (const r of regions)
      expect(
        filterCatalog(baseCatalog.entries, {
          mode: "TMO",
          region: r.name,
          organization: "Feuerwehr",
        }).some((e) => e.name === `${r.code}_10`),
      ).toBe(true);
    expect(baseCatalog.entries.some((e) => e.name === "ME_22")).toBe(true);
    expect(baseCatalog.entries.some((e) => e.name === "ME_26")).toBe(false);
  });
  it("wendet auf DMO und TMOa keine Ortsfilter an und unterscheidet die DMO-Bereiche", () => {
    const found = filterCatalog(baseCatalog.entries, {
      mode: "DMO",
      region: "Duisburg",
      organization: "Feuerwehr",
    }).map((e) => e.name);
    expect(found).toContain("307_F*");
    expect(found).toContain("Marsch*");
    expect(found).not.toContain("603_R*");
    expect(
      filterCatalog(baseCatalog.entries, {
        mode: "DMO",
        organization: "Rettungsdienst",
      }).some((e) => e.name === "603_R*"),
    ).toBe(true);
    expect(
      filterCatalog(baseCatalog.entries, { mode: "TMOa", region: "Duisburg" }),
    ).toHaveLength(20);
    expect(
      baseCatalog.entries
        .filter((e) => e.mode !== "TMO")
        .every((e) => e.region === ""),
    ).toBe(true);
  });
  it("enthält die genau benannten TBZ-, EURO-, ATF- und Hilfsorganisationsbereiche ohne doppelte IDs", () => {
    for (const name of [
      "TBZ_8184_UNI",
      "TBZ_8799_UNI",
      "TBZ_9000_UNI",
      "TBZ_8264_NW",
      "TBZ_8459_NW",
      "EURO 10",
      "NRW_ASB",
      "MHD_S_03",
      "BBK_ATF_08",
      "EUCOM 08",
    ])
      expect(baseCatalog.entries.some((e) => e.name === name)).toBe(true);
    expect(new Set(baseCatalog.entries.map((e) => e.id)).size).toBe(
      baseCatalog.entries.length,
    );
  });
});
describe("Angaben im Element und kompakter Druckkopf", () => {
  it("beginnt mit leerer Organisation und zeigt eingetragene Organisation als Information", () => {
    const p = blankProject(),
      n = newNode();
    expect(n.organization).toBe("");
    expect(visibleRows(n, p)).toEqual([]);
    n.organization = "Feuerwehr Musterstadt";
    expect(visibleRows(n, p)).toContainEqual({
      label: "Organisation",
      value: "Feuerwehr Musterstadt",
    });
  });
  it("zeigt nur angelegte und sichtbare leere Zusatzfelder als Ausfüllzeilen", () => {
    const p = blankProject(),
      n = newNode();
    n.fields = [
      {
        id: uid(),
        label: "Nachtrag",
        value: "",
        visible: true,
        contact: false,
      },
    ];
    expect(visibleRows(n, p).some((r) => r.label === "Nachtrag")).toBe(false);
    n.keepEmptyFields = true;
    expect(visibleRows(n, p).some((r) => r.label === "Nachtrag")).toBe(true);
    n.fields[0].visible = false;
    expect(visibleRows(n, p).some((r) => r.label === "Nachtrag")).toBe(false);
  });
  it("übernimmt bestehende getrennte Kennungen in das gemeinsame Feld ohne Textverlust", () => {
    const p = blankProject(),
      n = newNode();
    p.nodes = [n];
    p.layoutRevision = 2;
    n.shortName = "EA 1";
    n.callsign = "Florian Musterstadt 1";
    const migrated = migrateProject(p);
    expect(migrated.nodes[0].shortName).toBe("EA 1 · Florian Musterstadt 1");
    expect(migrated.nodes[0].callsign).toBe("");
    expect(migrateProject(migrated)).toEqual(migrated);
  });
  it("entfernt Blattbezeichnung, Format und Plannummer und setzt Metadaten rechts daneben", () => {
    const p = blankProject();
    p.metadata.title = "Musterplan";
    p.metadata.author = "Musterfrau";
    p.metadata.planNumber = "VERBORGEN-123";
    const out = renderPrint(p, buildScene(p, []));
    const doc = new DOMParser().parseFromString(out.svg, "image/svg+xml");
    expect(out.svg).not.toContain("VERBORGEN-123");
    expect(out.svg).not.toContain("Blatt 1/1");
    expect(out.svg).not.toContain("Querformat");
    expect(out.svg).not.toContain(">Fernmeldeskizze<");
    const author = [...doc.querySelectorAll("text")].find(
      (t) => t.textContent === "Musterfrau",
    )!;
    expect(Number(author.getAttribute("x"))).toBeGreaterThan(out.width / 2);
    expect(Number(author.getAttribute("y"))).toBeLessThan(30);
  });
});
describe("Gruppenrahmen und verschiebbare Verbindungswege", () => {
  function sample() {
    const p = blankProject();
    p.nodes = [newNode("Einsatzleitung"), newNode(), newNode("Fahrzeug")];
    p.nodes.forEach((n, i) => {
      p.positions[n.id] = { x: i * 350, y: i === 1 ? 150 : 0, fixed: false };
    });
    p.communications = [
      {
        id: uid(),
        sourceId: p.nodes[0].id,
        targetIds: [p.nodes[2].id],
        talkgroups: [{ mode: "TMO", name: "MUSTER" }],
        additional: true,
        label: "",
        waypoint: { x: 490, y: 220 },
      },
    ];
    return p;
  }
  it("führt den gewählten Wegpunkt außerhalb der Kästen und hält alle Abschnitte orthogonal", () => {
    const p = sample(),
      s = buildScene(p, []),
      r = s.routes[0],
      l = r.label!;
    for (const n of s.nodes) {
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
      for (const path of r.paths)
        for (let i = 1; i < path.length; i++) {
          expect(
            path[i - 1].x === path[i].x || path[i - 1].y === path[i].y,
          ).toBe(true);
          expect(crossesRect(path[i - 1], path[i], n)).toBe(false);
        }
    }
    expect(r.paths[0].at(-1)).toEqual(r.handle);
    expect(r.paths[1][0]).toEqual(r.handle);
    p.positions[p.nodes[0].id].x = -100;
    const moved = buildScene(p, []);
    expect(moved.routes[0].paths[0][0]).not.toEqual(r.paths[0][0]);
  });
  it("speichert Wege und benannte Gruppen vollständig und druckt den Rahmen", () => {
    const p = sample();
    p.areas = [
      {
        id: uid(),
        name: "Abschnitt <Nord>",
        color: "#3974a8",
        nodeIds: p.nodes.slice(0, 2).map((n) => n.id),
      },
    ];
    expect(parseProject(JSON.stringify(p))).toEqual(p);
    const s = buildScene(p, []),
      a = s.areas[0];
    for (const n of s.nodes.slice(0, 2)) {
      expect(a.x).toBeLessThan(n.x);
      expect(a.y).toBeLessThan(n.y);
      expect(a.x + a.width).toBeGreaterThan(n.x + n.width);
      expect(a.y + a.height).toBeGreaterThan(n.y + n.height);
    }
    const out = renderPrint(p, s);
    expect(out.svg).toContain("data-area-frame");
    expect(out.svg).toContain("Abschnitt &lt;Nord&gt;");
    expect(out.svg).toContain('fill-opacity="0.07"');
    removeNodes(p, [p.nodes[0].id]);
    expect(p.areas[0].nodeIds).toHaveLength(1);
  });
});
