import DOMPurify from "dompurify";

export function sanitizeSvg(input: string): string {
  if (input.length > 1024 * 1024)
    throw new Error("Die SVG-Datei ist größer als 1 MB.");
  const cleaned = DOMPurify.sanitize(input, {
    USE_PROFILES: { svg: true, svgFilters: false },
    FORBID_TAGS: [
      "style",
      "script",
      "foreignObject",
      "animate",
      "animateMotion",
      "animateTransform",
      "set",
      "image",
      "a",
      "feImage",
      "filter",
    ],
    FORBID_ATTR: ["style"],
  });
  const doc = new DOMParser().parseFromString(cleaned, "image/svg+xml");
  if (
    doc.querySelector("parsererror") ||
    doc.documentElement.localName !== "svg"
  )
    throw new Error("Keine gültige SVG-Datei.");
  const root = doc.documentElement;
  for (const el of [root, ...Array.from(root.querySelectorAll("*"))]) {
    for (const a of Array.from(el.attributes)) {
      const value = a.value.trim();
      if (
        /^on/i.test(a.name) ||
        (/href$/i.test(a.name) && !/^#[\w.-]+$/.test(value)) ||
        (/url\s*\(/i.test(value) && !/^url\(#[\w.-]+\)$/.test(value))
      )
        el.removeAttribute(a.name);
    }
  }
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  if (!root.getAttribute("viewBox")) {
    const w = parseFloat(root.getAttribute("width") || "100"),
      h = parseFloat(root.getAttribute("height") || "100");
    root.setAttribute(
      "viewBox",
      `0 0 ${Number.isFinite(w) && w > 0 ? w : 100} ${Number.isFinite(h) && h > 0 ? h : 100}`,
    );
  }
  return new XMLSerializer().serializeToString(root);
}
export function safeLogo(input: string) {
  if (!input) return "";
  if (
    !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(input) ||
    input.length > 3 * 1024 * 1024
  )
    throw new Error(
      "Logos müssen PNG-, JPEG- oder WebP-Dateien bis 2 MB sein.",
    );
  return input;
}
export const escapeXml = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );
