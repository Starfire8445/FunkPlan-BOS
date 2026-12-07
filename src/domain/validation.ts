import type { Project, SymbolDefinition, CatalogEntry } from "./model";
import { assertStructure } from "./model";
import { nodeSize } from "./layout";
import { sheetMetrics } from "../render/print";
import type { Scene } from "../render/scene";
export type Finding = {
  id: string;
  text: string;
  nodeId?: string;
  communicationId?: string;
};
export function validateProject(
  p: Project,
  symbols: SymbolDefinition[],
  catalog: CatalogEntry[],
  scene: Scene,
): Finding[] {
  const out: Finding[] = [];
  const add = (id: string, text: string, nodeId?: string) =>
    out.push({ id, text, nodeId });
  try {
    assertStructure(p);
  } catch (e) {
    add("structure", (e as Error).message);
  }
  const roots = p.nodes.filter(
    (n) => !p.hierarchy.some((r) => r.childId === n.id),
  );
  if (roots.length > 1)
    roots.forEach((n) =>
      add("root-" + n.id, "Eigenständiges Wurzelelement: " + n.label, n.id),
    );
  for (const n of p.nodes) {
    if (!symbols.some((s) => s.id === n.symbolId))
      add("symbol-" + n.id, "Taktisches Zeichen fehlt: " + n.label, n.id);
    if (!n.label.trim())
      add("label-" + n.id, "Element ohne Bezeichnung.", n.id);
    for (const t of n.internalTalkgroups)
      if (t.catalogId && !catalog.some((c) => c.id === t.catalogId))
        add(
          "internal-" + n.id + t.catalogId,
          "Interne Rufgruppe nicht mehr im Katalog: " + t.name,
          n.id,
        );
  }
  for (const h of p.hierarchy) {
    if (
      !p.communications.some(
        (c) =>
          c.sourceId === h.parentId &&
          c.targetIds.includes(h.childId) &&
          c.talkgroups.some((t) => t.name.trim()),
      )
    )
      add(
        "talk-" + h.id,
        "Keine Rufgruppe zugewiesen: " +
          p.nodes.find((n) => n.id === h.childId)?.label,
        h.childId,
      );
  }
  for (const c of p.communications)
    for (const t of c.talkgroups)
      if (t.catalogId && !catalog.some((e) => e.id === t.catalogId))
        out.push({
          id: "catalog-" + c.id + t.catalogId,
          text: "Rufgruppe nicht mehr im Katalog: " + t.name,
          communicationId: c.id,
        });
  const ns = scene.nodes;
  for (let i = 0; i < ns.length; i++)
    for (let j = i + 1; j < ns.length; j++) {
      const a = ns[i],
        b = ns[j];
      if (
        a.x < b.x + b.width - 1 &&
        a.x + a.width > b.x + 1 &&
        a.y < b.y + b.height - 1 &&
        a.y + a.height > b.y + 1
      )
        add(
          "overlap-" + a.id + b.id,
          "Elemente überlappen: " +
            p.nodes.find((n) => n.id === a.id)?.label +
            " / " +
            p.nodes.find((n) => n.id === b.id)?.label,
          a.id,
        );
    }
  for (const r of scene.routes) {
    if (r.label)
      for (const n of ns) {
        const l = r.label;
        if (
          l.x - l.width / 2 < n.x + n.width &&
          l.x + l.width / 2 > n.x &&
          l.y - l.height / 2 < n.y + n.height &&
          l.y + l.height / 2 > n.y
        )
          add(
            "label-overlap-" + r.id + n.id,
            "Kommunikationsfeld überlappt ein Element: " +
              p.nodes.find((a) => a.id === n.id)?.label,
            n.id,
          );
      }
    for (const points of r.paths)
      for (let j = 1; j < points.length; j++) {
        const a = points[j - 1],
          b = points[j];
        for (const n of ns) {
          if (n.id === r.source || r.targets.includes(n.id)) continue;
          const cross =
            a.x === b.x
              ? a.x > n.x + 1 &&
                a.x < n.x + n.width - 1 &&
                Math.min(a.y, b.y) < n.y + n.height &&
                Math.max(a.y, b.y) > n.y
              : a.y > n.y + 1 &&
                a.y < n.y + n.height - 1 &&
                Math.min(a.x, b.x) < n.x + n.width &&
                Math.max(a.x, b.x) > n.x;
          if (cross && !out.some((f) => f.id === "line-" + r.id + n.id))
            add(
              "line-" + r.id + n.id,
              "Verbindung verläuft durch ein Element: " +
                p.nodes.find((a) => a.id === n.id)?.label,
              n.id,
            );
        }
      }
  }
  const metrics = sheetMetrics(p, scene);
  if (metrics.minFontMm < 2.5)
    add(
      "font",
      `Kleine Druckschrift (${metrics.minFontMm.toFixed(1)} mm). Empfehlung: ${metrics.recommended}.`,
    );
  if (metrics.clipped)
    add(
      "clip",
      "Die Skizze überschreitet die Druckfläche. Skalierung reduzieren.",
    );
  return out;
}
