import type { Rect } from "../domain/layout";
import { arrangeRadioChips } from "../domain/radio-display";
import type { SceneRoute, SceneNode } from "./scene";
import { orthogonalRoute, segmentLayoutAt, type Point } from "./routing";

/** Ein frei verschiebbarer gemeinsamer Wegpunkt; Anschlüsse folgen weiter den Elementen. */
export function withWaypoint(
  route: SceneRoute,
  desired: Point,
  nodes: SceneNode[],
  labels: Rect[] = [],
): SceneRoute {
  const obstacles = [...nodes, ...labels];
  const source = nodes.find((n) => n.id === route.source)!;
  const targets = route.targets
    .map((id) => nodes.find((n) => n.id === id)!)
    .filter(Boolean);
  const atPoint = (point: Point): SceneRoute => {
    const junction = { ...point, width: 0, height: 0 };
    const paths = [
      orthogonalRoute(source, junction, nodes),
      ...targets.map((target) => orthogonalRoute(junction, target, nodes)),
    ];
    const layout = segmentLayoutAt(paths, point) ?? "horizontal";
    return {
      ...route,
      paths,
      handle: point,
      label: route.label
        ? { ...point, ...arrangeRadioChips(route.label.chips, layout) }
        : undefined,
    };
  };
  type Size = Pick<Rect, "width" | "height">;
  const handleSize = { width: 12, height: 12 };
  const overlaps = (point: Point, size: Size) => {
    const marginX = size.width / 2 + 8;
    const marginY = size.height / 2 + 8;
    return obstacles.some(
      (r) =>
        point.x > r.x - marginX &&
        point.x < r.x + r.width + marginX &&
        point.y > r.y - marginY &&
        point.y < r.y + r.height + marginY,
    );
  };
  const closestClearPoint = (size: Size): Point => {
    const marginX = size.width / 2 + 8;
    const marginY = size.height / 2 + 8;
    const nearby = obstacles
      .flatMap((r) => [
        { x: r.x - marginX - 0.5, y: desired.y },
        { x: r.x + r.width + marginX + 0.5, y: desired.y },
        { x: desired.x, y: r.y - marginY - 0.5 },
        { x: desired.x, y: r.y + r.height + marginY + 0.5 },
      ])
      .filter((p) => !overlaps(p, size))
      .sort(
        (a, b) =>
          Math.hypot(a.x - desired.x, a.y - desired.y) -
          Math.hypot(b.x - desired.x, b.y - desired.y),
      );
    return (
      nearby[0] || {
        x: Math.max(...obstacles.map((r) => r.x + r.width)) + marginX + 1,
        y: desired.y,
      }
    );
  };
  const requested = atPoint(desired);
  if (!overlaps(desired, requested.label ?? handleSize)) return requested;
  const moved = atPoint(closestClearPoint(requested.label ?? handleSize));
  if (!moved.label || !overlaps(moved.handle!, moved.label)) return moved;
  const horizontal = arrangeRadioChips(moved.label.chips, "horizontal");
  const vertical = arrangeRadioChips(moved.label.chips, "vertical");
  return atPoint(
    closestClearPoint({ width: horizontal.width, height: vertical.height }),
  );
}
