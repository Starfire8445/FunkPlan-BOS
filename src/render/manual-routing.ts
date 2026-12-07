import type { Rect } from "../domain/layout";
import type { SceneRoute, SceneNode } from "./scene";
import { orthogonalRoute, type Point } from "./routing";

/** Ein frei verschiebbarer gemeinsamer Wegpunkt; Anschlüsse folgen weiter den Elementen. */
export function withWaypoint(
  route: SceneRoute,
  desired: Point,
  nodes: SceneNode[],
  labels: Rect[] = [],
): SceneRoute {
  const marginX = (route.label?.width || 12) / 2 + 8,
    marginY = (route.label?.height || 12) / 2 + 8;
  const obstacles: Rect[] = [...nodes, ...labels];
  const contains = (p: Point, r: Rect) =>
    p.x > r.x - marginX &&
    p.x < r.x + r.width + marginX &&
    p.y > r.y - marginY &&
    p.y < r.y + r.height + marginY;
  let point = { ...desired };
  if (obstacles.some((r) => contains(point, r))) {
    const candidates = obstacles
      .flatMap((r) => [
        { x: r.x - marginX - 0.5, y: point.y },
        { x: r.x + r.width + marginX + 0.5, y: point.y },
        { x: point.x, y: r.y - marginY - 0.5 },
        { x: point.x, y: r.y + r.height + marginY + 0.5 },
      ])
      .filter((p) => !obstacles.some((r) => contains(p, r)))
      .sort(
        (a, b) =>
          Math.hypot(a.x - desired.x, a.y - desired.y) -
          Math.hypot(b.x - desired.x, b.y - desired.y),
      );
    point = candidates[0] || {
      x: Math.max(...obstacles.map((r) => r.x + r.width)) + marginX + 1,
      y: point.y,
    };
  }
  const source = nodes.find((n) => n.id === route.source)!,
    targets = route.targets
      .map((id) => nodes.find((n) => n.id === id)!)
      .filter(Boolean);
  const junction = { ...point, width: 0, height: 0 };
  const paths = [
    orthogonalRoute(source, junction, nodes),
    ...targets.map((target) => orthogonalRoute(junction, target, nodes)),
  ];
  return {
    ...route,
    paths,
    handle: point,
    label: route.label ? { ...route.label, ...point } : undefined,
  };
}
