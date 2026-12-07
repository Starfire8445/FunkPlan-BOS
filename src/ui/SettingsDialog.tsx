import { useRef, useState } from "react";
import { Upload, Download, ShieldCheck, Database, Trash2 } from "lucide-react";
import {
  blankProject,
  defaultSettings,
  type ApplicationSettings,
} from "../domain/model";
import { useStore } from "../state/store";
import { clearLocalData, defaultPreferences } from "../lib/db";
import { saveSettings, parseSettings, readTextFile } from "../lib/files";
import { safeLogo } from "../lib/sanitize";
import { Button, Modal, Select, TextField } from "./common";
export function SettingsDialog({ onClose }: { onClose: () => void }) {
  const preferences = useStore((s) => s.preferences);
  const [tab, setTab] = useState("defaults"),
    [clearing, setClearing] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    settingsInput = useRef<HTMLInputElement>(null);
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
            <TextField
              label="Standard-Unterlagenart"
              value={settings.purpose || "Funkskizze"}
              onCommit={(purpose) => patch({ purpose })}
            />
            <div className="field-columns">
              <TextField
                label="Standard-Version"
                value={settings.revision || "1.0"}
                onCommit={(revision) => patch({ revision })}
              />
              <TextField
                label="Standard-Stand"
                value={settings.status || "Entwurf"}
                onCommit={(status) => patch({ status })}
              />
            </div>
            <TextField
              label="Standard-Plannummer"
              value={settings.planNumber || ""}
              onCommit={(planNumber) => patch({ planNumber })}
            />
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
                  for (const key of [
                    "purpose",
                    "revision",
                    "status",
                    "planNumber",
                  ] as const)
                    if (settings[key] !== undefined)
                      p.metadata[key] = settings[key]!;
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
            <Button
              className="full"
              onClick={() => {
                const p = useStore.getState().project;
                patch({
                  service: p.metadata.service,
                  author: p.metadata.author,
                  logo: p.metadata.logo,
                  purpose: p.metadata.purpose,
                  revision: p.metadata.revision,
                  status: p.metadata.status,
                  planNumber: p.metadata.planNumber,
                  paper: p.print.paper,
                  orientation: p.print.orientation,
                  view: structuredClone(p.view),
                });
                useStore
                  .getState()
                  .notify(
                    "Kopfzeile, Logo und Darstellung aus dem aktuellen Projekt als Vorgaben übernommen.",
                  );
              }}
            >
              Aktuelles Projekt als Vorgaben übernehmen
            </Button>
            <div className="button-row">
              <Button
                icon={Download}
                className="primary"
                onClick={() => saveSettings(settings)}
              >
                Vorgaben als Datei speichern
              </Button>
              <Button
                icon={Upload}
                onClick={() => settingsInput.current?.click()}
              >
                Vorgaben laden
              </Button>
            </div>
            <input
              hidden
              ref={settingsInput}
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  const settings = parseSettings(
                    await readTextFile(file, 4 * 1024 * 1024),
                  );
                  patch(settings);
                  useStore
                    .getState()
                    .notify(
                      "Vorgaben geladen. Über „Vorgaben auf aktuelles Projekt anwenden“ werden sie in die offene Planung übernommen.",
                    );
                } catch (e) {
                  useStore.getState().notify((e as Error).message);
                }
              }}
            />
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
              Die taktischen Zeichen stammen aus den Empfehlungen des
              Bundesamtes für Bevölkerungsschutz und Katastrophenhilfe (BBK).
              Eigene Kombinationen werden als eigene Symbole gespeichert.
            </p>
            <p>
              <a
                href="https://www.lernplattform-babz-bund.de/"
                target="_blank"
                rel="noreferrer"
              >
                BBK/BABZ-Lernplattform
              </a>{" "}
              ·{" "}
              <a
                href={import.meta.env.BASE_URL + "symbol-sources.txt"}
                target="_blank"
                rel="noreferrer"
              >
                Quellen und Nutzungsbedingungen
              </a>
            </p>
            <h3>Bedienung</h3>
            <p>
              Wähle ein Element im Organisationsbaum oder in der Skizze. Rechts
              bearbeitest du Nummer, Bezeichnung, Zeichen, Organisation,
              Ansprechpartner, Telefonnummer und Mannschaftsstärke. Die Nummer
              ist z. B. die Einsatzabschnittsnummer; Kurzbezeichnung / OPTA
              steht mittig unter dem taktischen Zeichen. Ein Typwechsel benennt
              nur automatisch benannte Elemente um. Mehrere Elemente mit Strg/⌘
              markieren und „Auswahl gruppieren“ wählen, um einen benannten
              Gruppenrahmen anzulegen. Wähle eine Kommunikationsverbindung und
              ziehe ihren blauen Griff, um den Verbindungsweg anzupassen.
              „Verbindungsweg zurücksetzen“ stellt die automatische Führung
              wieder her.
            </p>
            <p>
              Rechtsklick auf ein Element: Unterelement nach unten oder
              neutrales seitliches Element links/rechts anlegen. Den Elementtyp
              und das taktische Zeichen kannst du danach unabhängig auswählen.
              Neue Zeichen findest du im Katalog; unter „Eigene Symbole“ lässt
              sich ein Zeichen aus Grundform, Organisationsfarbe, Zusatzzeichen
              und Beschriftung zusammensetzen.
            </p>
            <p>
              Eine bestehende Linie anklicken, um ihre Rufgruppen und gemeinsam
              verbundenen Ziele zu bearbeiten. „Kommunikation hinzufügen“ öffnet
              eine Auswahl von Ausgangspunkt und Zielen für eine freie
              Verbindung. Eine gemeinsame Verbindung kann mehrere Empfänger und
              bis zu drei Rufgruppen enthalten. Interne Rufgruppen gehören
              dagegen nur zum ausgewählten Element.
            </p>
            <p>
              Öffne links den Rufgruppenkatalog, suche nach Stadt, Kürzel,
              Rufgruppenname oder Kurzwahl und klicke einen Eintrag zum Zuweisen
              an. Eigene Rufgruppen erscheinen nach dem Speichern im Katalog.
              „Alle Filter zurücksetzen“ zeigt wieder den gesamten Katalog; der
              Stern markiert Favoriten.
            </p>
            <p>
              Projektlogo und Kopfzeile bearbeitest du unter
              Projektinformationen. In den Einstellungen können diese Angaben
              als Vorgaben übernommen, als Datei gespeichert und später geladen
              werden. Die Druckvorschau enthält alle Planangaben oben und lässt
              den unteren Bereich für die Skizze frei.
            </p>
            <p>
              Strg/⌘+S: Projektdatei · Strg/⌘+Z: Rückgängig · Strg/⌘+Umschalt+Z:
              Wiederholen · Strg/⌘+D: Duplizieren · F: Gesamtansicht · Entf:
              Auswahl löschen. Mehrfachauswahl mit Strg/⌘ oder Umschalt.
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
              FunkPlan BOS 1.3 · React Flow, jsPDF, SVG2PDF, DOMPurify, idb,
              Zustand und weitere freie Bibliotheken. Vollständige Quellen und
              Lizenzhinweise im Projektverzeichnis.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}
