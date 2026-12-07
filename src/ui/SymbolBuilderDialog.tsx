import { useMemo, useState } from "react";
import { Download, Save } from "lucide-react";
import {
  defaultBuilder,
  generateTacticalSymbol,
  organizations,
  type BuilderConfig,
} from "../domain/symbol-builder";
import { builtInSymbols } from "../domain/symbols";
import { uid, type SymbolDefinition } from "../domain/model";
import { useStore } from "../state/store";
import { download, filename } from "../lib/files";
import { sanitizeSvg } from "../lib/sanitize";
import { Button, Check, Modal, Select, TextField } from "./common";
export function SymbolBuilderDialog({ onClose }: { onClose: () => void }) {
  const [config, setConfig] = useState<BuilderConfig>({ ...defaultBuilder }),
    [name, setName] = useState("Eigenes taktisches Zeichen");
  const patch = (data: Partial<BuilderConfig>) =>
    setConfig((c) => ({ ...c, ...data }));
  const svg = useMemo(
    () => generateTacticalSymbol(config, builtInSymbols),
    [config],
  );
  const supplements = builtInSymbols.filter((s) =>
    s.reference.startsWith("4."),
  );
  function save() {
    const symbol: SymbolDefinition = {
      id: "own-" + uid(),
      label: name.trim(),
      category: "Eigene Symbole",
      keywords: [config.organization, config.marker, config.label],
      source: "Eigene Kombination nach den BBK-Grund- und Zusatzzeichen",
      reference: "",
      license: "Grafikgrundlagen BBK; siehe Quellen & Hilfe",
      svg: sanitizeSvg(svg),
    };
    useStore.getState().preferencesEdit((p) => p.symbols.push(symbol));
    useStore.getState().commit((p) => {
      p.ownSymbols.push(symbol);
      const selected = useStore.getState().selected[0];
      const node = p.nodes.find((n) => n.id === selected);
      if (node) node.symbolId = symbol.id;
    });
    useStore
      .getState()
      .notify(
        "Eigenes Zeichen gespeichert" +
          (useStore.getState().selected.length
            ? " und dem ausgewählten Element zugewiesen."
            : "."),
      );
    onClose();
  }
  return (
    <Modal title="Taktischen Zeichengenerator öffnen" onClose={onClose}>
      <div className="modal-body symbol-builder">
        <div className="builder-preview">
          <img
            src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)}
            alt="Vorschau des selbst zusammengestellten taktischen Zeichens"
          />
        </div>
        <label className="field">
          <span>Name für die Bibliothek</span>
          <input
            aria-label="Name für die Bibliothek"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="field-columns">
          <Select
            label="Grundzeichen"
            value={config.base}
            onChange={(base) => patch({ base: base as BuilderConfig["base"] })}
          >
            <option value="1.1">Taktische Formation</option>
            <option value="1.2">Person</option>
            <option value="1.3">Landfahrzeug</option>
            <option value="1.6">Stelle / Einrichtung</option>
          </Select>
          <Select
            label="Organisationsfarbe"
            value={config.organization}
            onChange={(organization) =>
              patch({
                organization: organization as BuilderConfig["organization"],
              })
            }
          >
            {Object.keys(organizations).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </Select>
        </div>
        <Select
          label="Größenordnung"
          value={config.marker}
          onChange={(marker) =>
            patch({ marker: marker as BuilderConfig["marker"] })
          }
        >
          {[
            "",
            "Trupp",
            "Staffel",
            "Gruppe",
            "Zug",
            "Bereitschaft",
            "Abteilung",
          ].map((s) => (
            <option key={s} value={s}>
              {s || "Keine"}
            </option>
          ))}
        </Select>
        <Check
          label="Führung / Leitung kennzeichnen"
          checked={config.leadership}
          onChange={(leadership) => patch({ leadership })}
        />
        <Check
          label="Versorgung / Logistik kennzeichnen"
          checked={config.logistics}
          onChange={(logistics) => patch({ logistics })}
        />
        <TextField
          label="Beschriftung im Zeichen"
          value={config.label}
          maxLength={24}
          onCommit={(label) => patch({ label })}
        />
        {[0, 1].map((index) => (
          <Select
            key={index}
            label={`Zusatzzeichen / Fachaufgabe ${index + 1}`}
            value={config.supplements[index] || ""}
            onChange={(value) => {
              const values = [...config.supplements];
              values[index] = value;
              patch({ supplements: values.filter(Boolean) });
            }}
          >
            <option value="">Keine</option>
            {supplements.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        ))}
        <p className="small muted">
          Eigene Kombination aus BBK-Grundzeichen, Organisationsfarbe,
          Größenordnung, Fachaufgaben und Beschriftung. Die vollständige
          Symbolbibliothek bleibt über „Taktische Zeichen“ verfügbar.
        </p>
        <div className="button-row">
          <Button
            icon={Save}
            className="primary"
            disabled={!name.trim()}
            onClick={save}
          >
            Zeichen speichern
          </Button>
          <Button
            icon={Download}
            onClick={() =>
              download(svg, filename(name) + ".svg", "image/svg+xml")
            }
          >
            SVG herunterladen
          </Button>
        </div>
      </div>
    </Modal>
  );
}
