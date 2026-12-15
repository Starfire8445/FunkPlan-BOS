import type { Rect } from "../domain/layout";
import type { RadioLayout } from "../domain/radio-display";
export type Point = { x: number; y: number };
type LabelSize = Pick<Rect, "width" | "height">;
type LabelSizes = Record<RadioLayout, LabelSize>;

export function segmentLayoutAt(
  paths: Point[][],
  point: Point,
  preferred?: RadioLayout,
): RadioLayout | undefined {
  let first: RadioLayout | undefined;
  for (const path of paths)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const vertical = a.x === b.x && a.y !== b.y;
      const horizontal = a.y === b.y && a.x !== b.x;
      const onVertical =
        vertical &&
        point.x === a.x &&
        point.y >= Math.min(a.y, b.y) &&
        point.y <= Math.max(a.y, b.y);
      const onHorizontal =
        horizontal &&
        point.y === a.y &&
        point.x >= Math.min(a.x, b.x) &&
        point.x <= Math.max(a.x, b.x);
      if (onVertical || onHorizontal) {
        const layout = onVertical ? "vertical" : "horizontal";
        if (!preferred || layout === preferred) return layout;
        first ??= layout;
      }
    }
  return first;
}
export function simplifyPath(points: Point[]): Point[] {
  const out: Point[] = [];
  for (const p of points) {
    if (out.length && out.at(-1)!.x === p.x && out.at(-1)!.y === p.y) continue;
    while (out.length > 1) {
      const a = out.at(-2)!,
        b = out.at(-1)!;
      if ((a.x === b.x && b.x === p.x) || (a.y === b.y && b.y === p.y))
        out.pop();
      else break;
    }
    out.push(p);
  }
  return out;
}
export function crossesRect(a: Point, b: Point, r: Rect, pad = 0): boolean {
  return a.x === b.x
    ? a.x > r.x - pad + 0.01 &&
        a.x < r.x + r.width + pad - 0.01 &&
        Math.min(a.y, b.y) < r.y + r.height + pad - 0.01 &&
        Math.max(a.y, b.y) > r.y - pad + 0.01
    : a.y > b.y - 0.01 &&
        a.y < b.y + 0.01 &&
        a.y > r.y - pad + 0.01 &&
        a.y < r.y + r.height + pad - 0.01 &&
        Math.min(a.x, b.x) < r.x + r.width + pad - 0.01 &&
        Math.max(a.x, b.x) > r.x - pad + 0.01;
}
export const rectIntersects = (a: Rect, b: Rect) =>
  a.x < b.x + b.width &&
  a.x + a.width > b.x &&
  a.y < b.y + b.height &&
  a.y + a.height > b.y;
export function labelPosition(
  paths: Point[][],
  sizes: LabelSizes,
  obstacles: Rect[],
) {
  const choices: { point: Point; layout: RadioLayout; score: number }[] = [];
  for (const points of paths)
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        vertical = a.x === b.x,
        layout = vertical ? "vertical" : "horizontal",
        size = sizes[layout],
        length = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      if (length < (vertical ? size.height : size.width) + 8) continue;
      for (const ratio of [0.5, 0.3, 0.7]) {
        const p = {
          x: a.x + (b.x - a.x) * ratio,
          y: a.y + (b.y - a.y) * ratio,
        };
        const r = {
          x: p.x - size.width / 2 - 3,
          y: p.y - size.height / 2 - 3,
          width: size.width + 6,
          height: size.height + 6,
        };
        if (!obstacles.some((n) => rectIntersects(r, n)))
          choices.push({
            point: p,
            layout,
            score: length - (ratio === 0.5 ? 0 : 20),
          });
      }
    }
  return choices.sort((a, b) => b.score - a.score)[0];
}
/** Wählt einen kurzen orthogonalen Weg über frei liegende Anschlussseiten. */
export function orthogonalRoute(
  a: Rect,
  b: Rect,
  obstacles: Rect[],
  label?: LabelSizes,
): Point[] {
  const ports = (r: Rect) => [
    { p: { x: r.x + r.width / 2, y: r.y + r.height }, dx: 0, dy: 1 },
    { p: { x: r.x + r.width, y: r.y + r.height / 2 }, dx: 1, dy: 0 },
    { p: { x: r.x, y: r.y + r.height / 2 }, dx: -1, dy: 0 },
    { p: { x: r.x + r.width / 2, y: r.y }, dx: 0, dy: -1 },
  ];
  const paddingX = Math.max(24, (label?.horizontal.width || 0) / 2 + 16),
    paddingY = Math.max(24, (label?.vertical.height || 0) / 2 + 16);
  const left = Math.min(...obstacles.map((n) => n.x), a.x, b.x) - paddingX,
    right =
      Math.max(
        ...obstacles.map((n) => n.x + n.width),
        a.x + a.width,
        b.x + b.width,
      ) + paddingX;
  const top = Math.min(...obstacles.map((n) => n.y), a.y, b.y) - paddingY,
    bottom =
      Math.max(
        ...obstacles.map((n) => n.y + n.height),
        a.y + a.height,
        b.y + b.height,
      ) + paddingY;
  let best: Point[] | undefined,
    bestScore = Infinity;
  const rects = [a, b, ...obstacles.filter((r) => r !== a && r !== b)];
  for (const start of ports(a))
    for (const end of ports(b)) {
      const s = { x: start.p.x + start.dx * 12, y: start.p.y + start.dy * 12 },
        t = { x: end.p.x + end.dx * 12, y: end.p.y + end.dy * 12 };
      const candidates: Point[][] = [
        [s, { x: t.x, y: s.y }, t],
        [s, { x: s.x, y: t.y }, t],
      ];
      const xs = [
        (s.x + t.x) / 2,
        left,
        right,
        ...obstacles.flatMap((n) => [n.x - 16, n.x + n.width + 16]),
      ];
      const ys = [
        (s.y + t.y) / 2,
        top,
        bottom,
        ...obstacles.flatMap((n) => [n.y - 16, n.y + n.height + 16]),
      ];
      for (const x of xs) candidates.push([s, { x, y: s.y }, { x, y: t.y }, t]);
      for (const y of ys) candidates.push([s, { x: s.x, y }, { x: t.x, y }, t]);
      for (const middle of candidates) {
        const points = simplifyPath([start.p, ...middle, end.p]);
        if (
          points.some(
            (p, i) =>
              i > 0 &&
              rects.some((r) =>
                crossesRect(points[i - 1], p, r, r === a || r === b ? 0 : 5),
              ),
          )
        )
          continue;
        const distance = points.reduce(
          (sum, p, i) =>
            i
              ? sum +
                Math.abs(p.x - points[i - 1].x) +
                Math.abs(p.y - points[i - 1].y)
              : 0,
          0,
        );
        const score =
          distance +
          Math.max(0, points.length - 2) * 24 +
          (label && !labelPosition([points], label, rects) ? 100000 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = points;
        }
      }
    }
  return (
    best || [
      { x: a.x + a.width, y: a.y + a.height / 2 },
      { x: right, y: a.y + a.height / 2 },
      { x: right, y: b.y + b.height / 2 },
      { x: b.x + b.width, y: b.y + b.height / 2 },
    ]
  );
}
