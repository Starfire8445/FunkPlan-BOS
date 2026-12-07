import { useRef, useState } from "react";
import { Upload, ShieldCheck, Database, Trash2 } from "lucide-react";
import {
  blankProject,
  defaultSettings,
  type ApplicationSettings,
} from "../domain/model";
import { useStore } from "../state/store";
import { clearLocalData, defaultPreferences } from "../lib/db";
import { safeLogo } from "../lib/sanitize";
import { Button, Modal, Select, TextField } from "./common";
export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const preferences = useStore((s) => s.preferences);
  const [tab, setTab] = useState("defaults"),
    [clearing, setClearing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const settings = preferences.settings;
  const patch = (p: Partial<ApplicationSettings>) =>
    useStore.getState().preferencesEdit((a) => Object.assign(a.settings, p));
  return (
    <Modal title="Einstellungen" onClose={onClose}>
      <nav className="settings-tabs">
        {[
          ["defaults", "Vorgaben"],
          ["privacy", "Lokale Daten"],
          ["sources", "Quellen & Hilfe"],
        ].map(([id, title]) => (
          <button
            key={id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {title}
          </button>
        ))}
      </nav>
      <div className="modal-body settings-body">
        {tab === "defaults" && (
          <>
            <p className="muted">
              Diese Angaben werden bei neuen Projekten übernommen.
            </p>
            <TextField
              label="Dienststelle / Organisation"
              value={settings.service}
              onCommit={(service) => patch({ service })}
            />
            <TextField
              label="Standardbearbeiter"
              value={settings.author}
              onCommit={(author) => patch({ author })}
            />
            <div className="field-columns">
              <Select
                label="Papierformat"
                value={settings.paper}
                onChange={(paper) =>
                  patch({ paper: paper as ApplicationSettings["paper"] })
                }
              >
                {["A4", "A3", "A2", "A1", "A0"].map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </Select>
              <Select
                label="Ausrichtung"
                value={settings.orientation}
                onChange={(orientation) =>
                  patch({
                    orientation:
                      orientation as ApplicationSettings["orientation"],
                  })
                }
              >
                <option value="landscape">Querformat</option>
                <option value="portrait">Hochformat</option>
              </Select>
            </div>
            <h3>Organisationslogo</h3>
            {settings.logo && (
              <img
                className="settings-logo"
                src={settings.logo}
                alt="Organisationslogo"
              />
            )}
            <div className="button-row">
              <Button icon={Upload} onClick={() => input.current?.click()}>
                Logo laden
              </Button>
              {settings.logo && (
                <Button icon={Trash2} onClick={() => patch({ logo: "" })}>
                  Entfernen
                </Button>
              )}
            </div>
            <p className="small muted">
              PNG, JPEG oder WebP · bis 2 MB · nur lokal gespeichert.
            </p>
            <Button
              className="full"
              onClick={() => {
                useStore.getState().commit((p) => {
                  p.metadata.service = settings.service;
                  p.metadata.author = settings.author;
                  p.metadata.logo = settings.logo;
                  p.print.paper = settings.paper;
                  p.print.orientation = settings.orientation;
                });
                useStore
                  .getState()
                  .notify("Vorgaben in das aktuelle Projekt übernommen.");
              }}
            >
              Vorgaben auf aktuelles Projekt anwenden
            </Button>
            <Button
              className="full"
              onClick={() => {
                patch({
                  view: structuredClone(useStore.getState().project.view),
                });
                useStore
                  .getState()
                  .notify(
                    "Aktuelle Anzeige als Vorgabe für neue Projekte gespeichert.",
                  );
              }}
            >
              Aktuelle Anzeige als Vorgabe speichern
            </Button>
            <input
              ref={input}
              hidden
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (file.size > 2 * 1024 * 1024) {
                  useStore
                    .getState()
                    .notify("Das Logo darf höchstens 2 MB groß sein.");
                  return;
                }
                try {
                  const data = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(String(reader.result));
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                  });
                  patch({ logo: safeLogo(data) });
                } catch {
                  useStore
                    .getState()
                    .notify("Das Logo konnte nicht gelesen werden.");
                }
              }}
            />
          </>
        )}
        {tab === "privacy" && (
          <>
            <div className="settings-feature">
              <ShieldCheck size={26} />
              <div>
                <h3>Deine Einsatzdaten bleiben lokal</h3>
                <p>
                  Projekte, Kontakte, eigene Zeichen, Kataloge und Favoriten
                  werden in diesem Browser verarbeitet. FunkPlan BOS überträgt
                  sie nicht an einen Server und verwendet kein Tracking.
                </p>
              </div>
            </div>
            <div className="settings-feature">
              <Database size={26} />
              <div>
                <h3>Browser-Speicher ist keine Datensicherung</h3>
                <p>
                  Die automatische Speicherung verwendet IndexedDB. Beim Löschen
                  von Browserdaten können Projekte verloren gehen. In anderen
                  Browsern oder Geräten stehen sie nicht automatisch zur
                  Verfügung. Sichere wichtige Projekte regelmäßig als
                  JSON-Datei.
                </p>
                <p>
                  Die Ablage ist nicht automatisch verschlüsselt oder behördlich
                  freigegeben. Die IT-Vorgaben deiner Organisation gelten
                  weiterhin.
                </p>
              </div>
            </div>
            <p>
              Die Offlinefunktion speichert ausschließlich die Anwendung selbst
              zwischen. Beim Laden der Anwendung erhält der jeweilige Webhost
              die üblichen Verbindungsdaten.
            </p>
            <Button
              className="danger full"
              icon={Trash2}
              disabled={clearing}
              onClick={async () => {
                if (
                  !window.confirm(
                    "Alle lokal gespeicherten Projekte, Vorlagen, eigenen Zeichen, Kataloge, Favoriten und Einstellungen löschen? Exportierte Dateien bleiben erhalten.",
                  )
                )
                  return;
                setClearing(true);
                useStore.setState({ hydrated: false });
                try {
                  await clearLocalData();
                  useStore.setState({
                    project: blankProject(defaultSettings),
                    preferences: defaultPreferences(),
                    templates: [],
                    past: [],
                    future: [],
                    selected: [],
                    selectedComm: null,
                    hydrated: true,
                    layoutVersion: useStore.getState().layoutVersion + 1,
                  });
                  useStore
                    .getState()
                    .notify("Lokale Anwendungsdaten gelöscht.");
                } catch {
                  useStore.setState({ hydrated: true });
                  useStore
                    .getState()
                    .notify(
                      "Lokale Daten konnten nicht vollständig gelöscht werden.",
                    );
                } finally {
                  setClearing(false);
                }
              }}
            >
              Alle lokalen Anwendungsdaten löschen
            </Button>
          </>
        )}
        {tab === "sources" && (
          <>
            <h3>Zeichenbasis</h3>
            <p>
              661 mitgegebene Original-SVGs aus dem BBK/BABZ-Paket „Taktische
              Zeichen im Bevölkerungsschutz – Empfehlungen zur Einführung einer
              FwDV 102/DV 102“. Begleitende Hinweise vom 10.02.2025;
              Publikation: Mai 2024, erste Auflage.
            </p>
            <p>
              Das Paket wird als überarbeitete Empfehlung geführt. FunkPlan BOS
              bestätigt damit keine verbindliche Einführung einer
              Dienstvorschrift. Projektbezogene Vorgaben der eigenen
              Organisation sind maßgeblich.
            </p>
            <p>
              © Bundesamt für Bevölkerungsschutz und Katastrophenhilfe.
              Quellenangabe erforderlich; kostenlose Weitergabe. Code- und
              Symbolrechte sind getrennt dokumentiert.
            </p>
            <a
              href="https://www.lernplattform-babz-bund.de/"
              target="_blank"
              rel="noreferrer"
            >
              BBK/BABZ-Lernplattform
            </a>
            <p>
              <a
                href={import.meta.env.BASE_URL + "symbol-sources.txt"}
                target="_blank"
                rel="noreferrer"
              >
                Zeichenquellen und Nutzungsbedingungen
              </a>
            </p>
            <h3>Digitalfunk und Rufgruppen</h3>
            <p>
              IdF NRW: Nutzungskonzept Rufgruppen nichtpolizeiliche
              Gefahrenabwehr NRW, Version 4.1, Stand 05.10.2026; Taschenkarte
              Digitalfunk BOS, 10/2026.
            </p>
            <p>
              Der Katalog enthält einen dokumentierten Auszug. Er prüft keine
              Schaltberechtigung, Zuweisung, örtliche Verfügbarkeit oder
              taktische Zulässigkeit. Regionale Kataloge können als JSON oder
              CSV importiert werden.
            </p>
            <h3>Weitere Referenzen</h3>
            <p>
              SKK: Empfehlungen für Taktische Zeichen im Bevölkerungsschutz,
              zweite korrigierte Auflage Januar 2012. Die Skizzen „Brand
              Hochhaus“, „Bereitschaft 1“ und das hessische
              Kommunikationsverzeichnis dienen als Darstellungsvorbilder. Ihre
              Original-Kontaktdaten werden nicht mitgeliefert.
            </p>
            <h3>Bedienung</h3>
            <p>
              Element anklicken: Eigenschaften bearbeiten. Linie anklicken:
              gemeinsame Kommunikation bearbeiten. Doppelklick auf eine
              unbelegte Führungslinie: Kommunikation anlegen. Mehrfachauswahl
              mit Strg/⌘ oder Umschalt. Rechtsklick auf ein Element:
              Kontextmenü.
            </p>
            <p>
              Strg/⌘+S: Projektdatei · Strg/⌘+Z: Rückgängig · Strg/⌘+Umschalt+Z:
              Wiederholen · Strg/⌘+D: Duplizieren · F: Gesamtansicht · Entf:
              Auswahl löschen.
            </p>
            <p>
              <a
                href={import.meta.env.BASE_URL + "third-party-notices.txt"}
                target="_blank"
                rel="noreferrer"
              >
                Drittanbieter-Lizenzhinweise
              </a>
            </p>
            <p className="small muted">
              FunkPlan BOS 1.0 · React Flow, jsPDF, SVG2PDF, DOMPurify, idb,
              Zustand und weitere freie Bibliotheken. Vollständige Quellen und
              Lizenzhinweise im Projektverzeichnis.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}
