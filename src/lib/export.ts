import { jsPDF } from "jspdf";
import "svg2pdf.js";
import { download } from "./files";
import type { PrintResult } from "../render/print";

export async function exportPdf(sheet: PrintResult, name: string) {
  if (sheet.clipped)
    throw new Error(
      "Die manuelle Skalierung schneidet die Skizze ab. Skalierung reduzieren oder „Auf eine Seite“ wählen.",
    );
  const element = new DOMParser().parseFromString(sheet.svg, "image/svg+xml")
    .documentElement as unknown as SVGSVGElement;
  const pdf = new jsPDF({
    unit: "mm",
    format: [sheet.width, sheet.height],
    orientation: sheet.width > sheet.height ? "landscape" : "portrait",
    compress: true,
  });
  pdf.setProperties({
    title: name,
    creator: "FunkPlan BOS",
    subject:
      "Taktische Zeichen: BBK / BABZ; Quellen und Nutzungsbedingungen in FunkPlan BOS",
  });
  await pdf.svg(element, {
    x: 0,
    y: 0,
    width: sheet.width,
    height: sheet.height,
  });
  pdf.save(name + ".pdf");
}
export async function exportPng(
  svg: string,
  width: number,
  height: number,
  name: string,
) {
  if (width * height > 64e6 || width > 16384 || height > 16384)
    throw new Error(
      "Die gewählte Auflösung ist zu groß. Bitte Auflösung verringern.",
    );
  const data = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(data);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width);
    canvas.height = Math.ceil(height);
    const ctx = canvas.getContext("2d");
    if (!ctx)
      throw new Error("PNG-Export wird von diesem Browser nicht unterstützt.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b
            ? resolve(b)
            : reject(new Error("PNG konnte nicht erstellt werden.")),
        "image/png",
      ),
    );
    download(blob, name + ".png", "image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}
