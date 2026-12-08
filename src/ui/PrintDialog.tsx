import { useMemo, useState } from "react";
import {
  Download,
  FileImage,
  FileJson2,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { useStore } from "../state/store";
import type { Scene } from "../render/scene";
import { renderDrawing, renderPrint } from "../render/print";
import { download, filename, saveProject } from "../lib/files";
import { Button, Check, Modal, Select } from "./common";
export function PrintDialog({
  scene,
  onClose,
}: {
  scene: Scene;
  onClose: () => void;
}) {
  const project = useStore((s) => s.project);
  const sheet = useMemo(() => renderPrint(project, scene), [project, scene]);
  const [busy, setBusy] = useState(""),
    [drawing, setDrawing] = useState(false),
    [transparent, setTransparent] = useState(false),
    [resolution, setResolution] = useState("2048");
  const patch = (data: Partial<typeof project.print>) =>
    useStore.getState().commit((p) => Object.assign(p.print, data));
  const run = async (label: string, fn: () => Promise<void> | void) => {
    setBusy(label);
    try {
      await fn();
      useStore.getState().notify("Export erstellt.");
    } catch (e) {
      useStore.getState().notify((e as Error).message);
    } finally {
      setBusy("");
    }
  };
  const name = filename(project.metadata.title);
  const graphicSvg = () =>
    drawing ? renderDrawing(scene, transparent) : sheet.svg;
  return (
    <Modal title="Druckvorschau und Export" wide onClose={onClose}>
      <div className="print-dialog">
        <aside className="print-settings">
          <Select
            label="Papierformat"
            value={project.print.paper}
            onChange={(paper) =>
              patch({ paper: paper as typeof project.print.paper })
            }
          >
            {["A4", "A3", "A2", "A1", "A0"].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </Select>
          <Select
            label="Ausrichtung"
            value={project.print.orientation}
            onChange={(v) =>
              patch({ orientation: v as "landscape" | "portrait" })
            }
          >
            <option value="landscape">Querformat</option>
            <option value="portrait">Hochformat</option>
          </Select>
          <Select
            label="Skalierung"
            value={project.print.scaleMode}
            onChange={(v) => patch({ scaleMode: v as "fit" | "manual" })}
          >
            <option value="fit">Gesamte Skizze auf eine Seite</option>
            <option value="manual">Manuelle Skalierung</option>
          </Select>
          {project.print.scaleMode === "manual" && (
            <label className="field">
              <span>Skalierung in Prozent</span>
              <input
                type="number"
                min="1"
                max="10000"
                value={Math.round(project.print.scale * 100)}
                onChange={(e) => {
                  if (Number(e.target.value) > 0)
                    patch({ scale: Number(e.target.value) / 100 });
                }}
              />
            </label>
          )}
          <Check
            label="Planrahmen anzeigen"
            checked={project.print.frame}
            onChange={(frame) => patch({ frame })}
          />
          <p className="small muted">
            SVG eignet sich zum Import in Visio Desktop und
            LibreOffice/OpenOffice Draw. Für die Weiterarbeit in FEplan
            zusätzlich die Projektdatei speichern.
          </p>
          <p className="small muted">
            Die Kopfzeile mit Version, Bearbeitung und Stand bleibt gleich groß.
            Die Skizze wird separat skaliert.
          </p>
          {(sheet.minFontMm < 2.5 || sheet.clipped) && (
            <div className="notice warning">
              <AlertTriangle size={17} />
              <div>
                {sheet.clipped
                  ? "Die Skizze überschreitet die Druckfläche. Bitte Skalierung reduzieren."
                  : `Kleinste Schrift: ${sheet.minFontMm.toFixed(1)} mm. Größeres Papier verbessert die Lesbarkeit.`}
                {sheet.recommended !== project.print.paper && (
                  <Button
                    onClick={() =>
                      patch({
                        paper: sheet.recommended as typeof project.print.paper,
                        scaleMode: "fit",
                      })
                    }
                  >
                    Empfehlung {sheet.recommended} übernehmen
                  </Button>
                )}
              </div>
            </div>
          )}
          <div className="export-section">
            <h3>PDF-Dokument</h3>
            <Button
              className="primary full"
              icon={FileText}
              disabled={!!busy || sheet.clipped}
              onClick={() =>
                void run("PDF wird erzeugt …", async () => {
                  const { exportPdf } = await import("../lib/export");
                  await exportPdf(sheet, name);
                })
              }
            >
              {busy.startsWith("PDF") ? busy : "PDF exportieren"}
            </Button>
            <p className="small muted">
              Zeichen, Linien und Text als Vektoren.
            </p>
          </div>
          <div className="export-section">
            <h3>Grafik und Projektdatei</h3>
            <Check
              label="Nur Skizze, ohne Drucklayout"
              checked={drawing}
              onChange={setDrawing}
            />
            {drawing && (
              <Check
                label="Transparenter Hintergrund"
                checked={transparent}
                onChange={setTransparent}
              />
            )}
            <Select
              label="PNG-Auflösung (lange Seite)"
              value={resolution}
              onChange={setResolution}
            >
              {["1024", "2048", "4096", "8192"].map((n) => (
                <option key={n} value={n}>
                  {n} px
                </option>
              ))}
            </Select>
            <div className="button-row">
              <Button
                icon={Download}
                disabled={!!busy || (!drawing && sheet.clipped)}
                onClick={() =>
                  void run("SVG", () =>
                    download(graphicSvg(), name + ".svg", "image/svg+xml"),
                  )
                }
              >
                SVG
              </Button>
              <Button
                icon={FileImage}
                disabled={!!busy || (!drawing && sheet.clipped)}
                onClick={() =>
                  void run("PNG wird erzeugt …", async () => {
                    const ratio = drawing
                      ? (scene.bounds.width + 40) / (scene.bounds.height + 40)
                      : sheet.width / sheet.height;
                    const side = Number(resolution);
                    const { exportPng } = await import("../lib/export");
                    await exportPng(
                      graphicSvg(),
                      ratio >= 1 ? side : side * ratio,
                      ratio >= 1 ? side / ratio : side,
                      name,
                    );
                  })
                }
              >
                PNG
              </Button>
            </div>
            <Button
              icon={FileJson2}
              className="full"
              onClick={() => saveProject(project)}
            >
              Bearbeitbare Projektdatei
            </Button>
            {busy && (
              <p className="small" role="status">
                {busy}
              </p>
            )}
          </div>
        </aside>
        <div className="print-preview">
          <div className="print-preview-meta">
            <span>
              {project.print.paper} ·{" "}
              {project.print.orientation === "landscape"
                ? "Querformat"
                : "Hochformat"}
            </span>
            <span>
              {sheet.width} × {sheet.height} mm · Blatt 1/1
            </span>
          </div>
          <div
            className="paper"
            dangerouslySetInnerHTML={{ __html: sheet.svg }}
          />
        </div>
      </div>
    </Modal>
  );
}
