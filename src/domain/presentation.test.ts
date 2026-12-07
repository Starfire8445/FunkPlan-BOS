import { describe, expect, it } from "vitest";
import {
  blankProject,
  LAYOUT_REVISION,
  newNode,
  uid,
  type Project,
  type OrganizationNode,
} from "./model";
import { autoLayout, nodeMetrics, nodeSize } from "./layout";
import { buildScene, nodeGraphic, type Scene } from "../render/scene";
import { crossesRect, rectIntersects } from "../render/routing";
import { migrateProject } from "../lib/files";

function tree(
  layout: "horizontal" | "vertical" = "horizontal",
  separate = false,
) {
  const p = blankProject(),
    root = newNode("Einsatzleitung");
  root.childrenLayout = layout;
  p.nodes.push(root);
  for (let i = 0; i < 3; i++)
    append(p, root, "Einsatzabschnitt", `${i + 1}. Abschnitt`);
  if (separate)
    for (const child of p.nodes.slice(1)) communication(p, root, [child]);
  else communication(p, root, p.nodes.slice(1));
  return p;
}
function append(
  p: Project,
  parent: OrganizationNode,
  kind: OrganizationNode["kind"],
  label: string,
  placement: "main" | "left" | "right" = "main",
) {
  const child = newNode(kind, label);
  p.nodes.push(child);
  p.hierarchy.push({
    id: uid(),
    parentId: parent.id,
    childId: child.id,
    placement,
    order: p.hierarchy.length,
  });
  return child;
}
function communication(
  p: Project,
  parent: OrganizationNode,
  children: OrganizationNode[],
) {
  p.communications.push({
    id: uid(),
    sourceId: parent.id,
    targetIds: children.map((n) => n.id),
    additional: false,
    label: "",
    talkgroups: [
      {
        mode: "TMO",
        name:
          children.length > 1
            ? "MUSTER_FÜHRUNG"
            : `MUSTER_${p.communications.length + 1}`,
      },
    ],
  });
}
function scene(p: Project) {
  p.positions = autoLayout(p);
  return buildScene(p, []);
}
function expectClear(s: Scene) {
  for (let i = 0; i < s.nodes.length; i++)
    for (let j = i + 1; j < s.nodes.length; j++)
      expect(rectIntersects(s.nodes[i], s.nodes[j])).toBe(false);
  for (const route of s.routes) {
    for (const path of route.paths)
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i];
        expect(a.x === b.x || a.y === b.y).toBe(true);
        // Einschließlich anderer Empfänger derselben Mehrpunktgruppe prüfen.
        for (const node of s.nodes) expect(crossesRect(a, b, node)).toBe(false);
        if (i > 1) {
          const before = path[i - 2];
          expect(
            (before.x === a.x && a.x === b.x) ||
              (before.y === a.y && a.y === b.y),
          ).toBe(false);
        }
      }
    if (route.label) {
      const l = route.label,
        r = {
          x: l.x - l.width / 2,
          y: l.y - l.height / 2,
          width: l.width,
          height: l.height,
        };
      for (const node of s.nodes) expect(rectIntersects(r, node)).toBe(false);
      expect(
        route.paths.some((path) =>
          path.some((b, i) => {
            if (!i) return false;
            const a = path[i - 1];
            return (
              (a.x === b.x &&
                l.x === b.x &&
                l.y >= Math.min(a.y, b.y) &&
                l.y <= Math.max(a.y, b.y)) ||
              (a.y === b.y &&
                l.y === b.y &&
                l.x >= Math.min(a.x, b.x) &&
                l.x <= Math.max(a.x, b.x))
            );
          }),
        ),
      ).toBe(true);
      for (const other of s.routes) {
        if (other === route || !other.label) continue;
        const q = other.label;
        expect(
          rectIntersects(r, {
            x: q.x - q.width / 2,
            y: q.y - q.height / 2,
            width: q.width,
            height: q.height,
          }),
        ).toBe(false);
      }
    }
  }
}
describe("Einheitliche Elementdarstellung", () => {
  it("behält Grundbreite und Mindesthöhe mit OPTA und Stärke bei", () => {
    const p = blankProject(),
      plain = newNode("Leitstelle"),
      info = newNode("Einsatzleitung");
    info.callsign = "Florian Musterstadt 1";
    info.strengthParts = { leaders: 0, groupLeaders: 1, crew: 8 };
    expect(nodeSize(plain, p)).toEqual({ width: 280, height: 160 });
    expect(nodeSize(info, p)).toEqual(nodeSize(plain, p));
  });
  it("zentriert auch lange Bezeichnungen einzeilig, vollständig und lesbar", () => {
    const p = blankProject(),
      n = newNode(
        "Untereinsatzabschnitt",
        "Untereinsatzabschnittsleitung\nMenschenrettung",
      );
    const m = nodeMetrics(n, p),
      doc = new DOMParser().parseFromString(
        `<svg>${nodeGraphic(n, p, new Map())}</svg>`,
        "image/svg+xml",
      );
    const title = doc.querySelector("[data-node-title] text")!;
    expect(title.getAttribute("text-anchor")).toBe("middle");
    expect(title.getAttribute("font-weight")).toBe("bold");
    expect(Number(title.getAttribute("x"))).toBe(m.width / 2);
    expect(title.querySelectorAll("tspan")).toHaveLength(1);
    expect(title.textContent).toBe(
      "Untereinsatzabschnittsleitung Menschenrettung",
    );
    expect(m.titleFontSize).toBeGreaterThanOrEqual(12);
  });
  for (const placement of ["right", "bottom"] as const)
    it(`hält Zusatzfelder und Kurzbezeichnung bei Platzierung ${placement} innerhalb des Rahmens`, () => {
      const p = blankProject(),
        n = newNode();
      n.infoPlacement = placement;
      n.shortName = "EA 1";
      n.callsign = "Florian Musterstadt ELW 1";
      n.strengthParts = { leaders: 1, groupLeaders: 2, crew: 18 };
      n.tacticalText = "Führung vor Ort";
      n.fields = [
        {
          id: uid(),
          label: "Ansprechpartner",
          value: "Frau Musterfrau, Abschnitt Nord",
          visible: true,
          contact: true,
        },
        {
          id: uid(),
          label: "Telefon",
          value: "MUSTER-TELEFONNUMMER",
          visible: true,
          contact: true,
        },
      ];
      const m = nodeMetrics(n, p),
        doc = new DOMParser().parseFromString(
          `<svg>${nodeGraphic(n, p, new Map())}</svg>`,
          "image/svg+xml",
        );
      const caption = doc.querySelector("[data-symbol-caption] text")!,
        table = doc.querySelector("[data-information-table]")!;
      expect(caption.textContent).toBe("EA 1");
      expect(Number(caption.getAttribute("x"))).toBe(m.symbolX + 41);
      expect(Number(caption.getAttribute("y"))).toBeGreaterThan(m.symbolY + 78);
      expect(m.detail).toEqual(["Führung vor Ort"]);
      const x = Number(table.getAttribute("x")),
        y = Number(table.getAttribute("y"));
      expect(x).toBeGreaterThanOrEqual(8);
      expect(x + m.tableWidth).toBeLessThanOrEqual(m.width - 8);
      expect(y).toBeGreaterThan(m.titleHeight + 6);
      expect(y + m.tableHeight).toBeLessThanOrEqual(m.height - 8);
    });
});
describe("Gerade Baumverbindungen", () => {
  it("verbindet ein einzelnes Unterelement ohne Knick", () => {
    const p = blankProject(),
      root = newNode("Einsatzleitung");
    p.nodes.push(root);
    append(p, root, "Einsatzabschnitt", "EA 1");
    const s = scene(p);
    expect(s.routes[0].paths).toHaveLength(1);
    expect(s.routes[0].paths[0]).toHaveLength(2);
    expectClear(s);
  });
  for (const separate of [false, true])
    for (const layout of ["vertical", "horizontal"] as const)
      it(`nutzt gemeinsame Leitungsachsen: ${layout}, ${separate ? "einzelne" : "geteilte"} Rufgruppen`, () => {
        const p = tree(layout, separate),
          s = scene(p),
          root = s.nodes[0],
          children = s.nodes.slice(1);
        expect(s.routes.filter((r) => r.label)).toHaveLength(separate ? 3 : 1);
        if (layout === "vertical") {
          expect(new Set(children.map((n) => n.x)).size).toBe(1);
          for (const r of s.routes)
            expect(r.paths[0][0]).toEqual({
              x: root.x + root.width / 2,
              y: root.y + root.height,
            });
        } else
          expect(root.x + root.width / 2).toBe(
            (children[0].x +
              children[0].width / 2 +
              children.at(-1)!.x +
              children.at(-1)!.width / 2) /
              2,
          );
        expectClear(s);
      });
  it("umgeht seitliche Teilbäume in verschachtelten vertikalen Listen", () => {
    const p = tree("vertical", true),
      children = p.nodes.slice(1);
    for (const child of children) {
      child.childrenLayout = "vertical";
      const side = append(p, child, "Stabsstelle", "Beratung", "left");
      side.notes = "Mehrzeilige Zusatzinformation";
      append(p, child, "Fahrzeug", "ELW");
      append(p, child, "Gruppe", "Gruppe");
    }
    expectClear(scene(p));
  });
  it("verbindet nahe freie Ziele geradlinig statt über einen Außenumweg", () => {
    const p = blankProject(),
      a = newNode(),
      b = newNode();
    p.nodes = [a, b];
    p.positions = {
      [a.id]: { x: 0, y: 0, fixed: false },
      [b.id]: { x: 320, y: 0, fixed: false },
    };
    communication(p, a, [b]);
    p.communications[0].additional = true;
    p.communications[0].talkgroups = [];
    const s = buildScene(p, []);
    expect(s.routes[0].paths[0]).toEqual([
      { x: 280, y: 80 },
      { x: 320, y: 80 },
    ]);
    expectClear(s);
  });
});
describe("Verschachtelung mit hohen Zusatzfeldern", () => {
  for (const layout of ["horizontal", "vertical"] as const)
    it(`berücksichtigt hohe seitliche Informationskästen bei ${layout} angeordneten Unterelementen`, () => {
      const p = tree(layout, true),
        children = p.nodes.slice(1);
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        child.childrenLayout = i % 2 ? "horizontal" : "vertical";
        const side = append(p, child, "Stabsstelle", "Lange Beratung", "left");
        side.infoPlacement = "bottom";
        side.fields = Array.from({ length: 5 }, (_, i) => ({
          id: uid(),
          label: `Zusatzinformation ${i + 1}`,
          value: "Ein längerer Inhalt für den seitlichen Informationskasten",
          visible: true,
          contact: false,
        }));
        communication(p, child, [side]);
        append(p, child, "Fahrzeug", "ELW");
      }
      const s = scene(p);
      expect(s.routes.filter((r) => r.label)).toHaveLength(
        p.communications.length,
      );
      expectClear(s);
    });
});
describe("Darstellungsupdate bestehender Dateien", () => {
  it("ordnet automatische Positionen aus 1.1 neu und erhält manuelle/fixierte Positionen und Inhalte", () => {
    const p = tree("vertical"),
      raw: any = structuredClone(p);
    delete raw.layoutRevision;
    raw.positions[raw.nodes[0].id] = { x: 1000, y: 1000, fixed: false };
    raw.positions[raw.nodes[1].id] = {
      x: 17,
      y: 19,
      fixed: false,
      manual: true,
    };
    raw.positions[raw.nodes[2].id] = { x: 31, y: 37, fixed: true };
    const restored = migrateProject(raw);
    expect(restored.layoutRevision).toBe(LAYOUT_REVISION);
    expect(restored.positions[raw.nodes[0].id]).not.toEqual(
      raw.positions[raw.nodes[0].id],
    );
    for (const n of raw.nodes.slice(1, 3))
      expect(restored.positions[n.id]).toEqual(raw.positions[n.id]);
    expect(restored.nodes).toEqual(raw.nodes);
    expect(restored.communications).toEqual(raw.communications);
    expect(migrateProject(restored)).toEqual(restored);
  });
});
