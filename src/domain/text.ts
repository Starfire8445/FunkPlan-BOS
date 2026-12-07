// Deterministische Näherung der Helvetica-/Arial-Breiten für SVG und Vektor-PDF.
const widths: Record<string, number> = {
  A: 0.667,
  B: 0.667,
  C: 0.722,
  D: 0.722,
  E: 0.667,
  F: 0.611,
  G: 0.778,
  H: 0.722,
  I: 0.278,
  J: 0.5,
  K: 0.667,
  L: 0.556,
  M: 0.833,
  N: 0.722,
  O: 0.778,
  P: 0.667,
  Q: 0.778,
  R: 0.722,
  S: 0.667,
  T: 0.611,
  U: 0.722,
  V: 0.667,
  W: 0.944,
  X: 0.667,
  Y: 0.667,
  Z: 0.611,
  a: 0.556,
  b: 0.556,
  c: 0.5,
  d: 0.556,
  e: 0.556,
  f: 0.278,
  g: 0.556,
  h: 0.556,
  i: 0.222,
  j: 0.222,
  k: 0.5,
  l: 0.222,
  m: 0.833,
  n: 0.556,
  o: 0.556,
  p: 0.556,
  q: 0.556,
  r: 0.333,
  s: 0.5,
  t: 0.278,
  u: 0.556,
  v: 0.5,
  w: 0.722,
  x: 0.5,
  y: 0.5,
  z: 0.5,
  " ": 0.278,
  "/": 0.278,
  "-": 0.333,
  ".": 0.278,
  ":": 0.278,
};
export const textWidth = (text: string, size = 12, bold = false) =>
  [...text].reduce(
    (sum, c) =>
      sum +
      (widths[c] ?? widths[c.normalize("NFD")[0]] ?? 0.64) *
        size *
        (bold ? 1.08 : 1.02),
    0,
  );
export function wrapToWidth(
  text: string,
  width: number,
  size = 12,
  bold = false,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (line && textWidth(line + " " + word, size, bold) > width) {
        lines.push(line);
        line = "";
      }
      if (textWidth(word, size, bold) > width) {
        for (const char of word) {
          if (line && textWidth(line + char, size, bold) > width) {
            lines.push(line);
            line = "";
          }
          line += char;
        }
      } else line = line ? line + " " + word : word;
    }
    if (line || !paragraph) lines.push(line);
  }
  return lines.length ? lines : [""];
}
