import { useRef, useState } from "react";
import { Upload, Download, Trash2 } from "lucide-react";
import {
  blankProject,
  DEFAULT_DOCUMENT_PURPOSE,
  defaultSettings,
  type ApplicationSettings,
} from "../domain/model";
import { applySettings, projectSettings } from "../domain/settings";
import { useStore } from "../state/store";
import { clearLocalData, defaultPreferences } from "../lib/db";
import { saveSettings, parseSettings, readTextFile } from "../lib/files";
import { safeLogo } from "../lib/sanitize";
import { Button, Modal, Select, TextField } from "./common";
import { Imprint, PrivacyNotice } from "./LegalNotice";

const settingsTabs = [
  ["defaults", "Vorgaben"],
  ["sources", "Quellen & Hilfe"],
  ["imprint", "Impressum"],
  ["privacy", "Datenschutzerklärung"],
] as const;
type SettingsTab = (typeof settingsTabs)[number][0];

export function SettingsDialog({
  onClose,
  initialTab = "defaults",
}: {
  onClose: () => void;
  initialTab?: "defaults" | "privacy";
}) {
  const project = useStore((s) => s.project);
  const [tab, setTab] = useState<SettingsTab>(initialTab),
    [clearing, setClearing] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    settingsInput = useRef<HTMLInputElement>(null);
  const settings = projectSettings(project);
  const patch = (p: Partial<ApplicationSettings>) =>
    useStore.getState().commit((project) => applySettings(project, p));
  return (
    <Modal
      title={
        initialTab === "privacy" ? "Datenschutzerklärung" : "Einstellungen"
      }
      onClose={onClose}
    >
      {initialTab !== "privacy" && (
        <nav className="settings-tabs" aria-label="Einstellungsbereiche">
          {settingsTabs.map(([id, title]) => (
            <button
              key={id}
              className={tab === id ? "active" : ""}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              {title}
            </button>
          ))}
        </nav>
      )}
      <div className="modal-body settings-body">
        {tab === "defaults" && (
          <>
            <p className="muted">
              Diese Angaben gelten direkt für das aktuelle Projekt und werden
              für neue Projekte übernommen.
            </p>
            <TextField
              label="Dienststelle / Organisation"
              value={settings.service}
              onCommit={(service) => patch({ service })}
            />
            <TextField
              label="Bearbeiter"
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
              label="Unterlagenart"
              value={settings.purpose || DEFAULT_DOCUMENT_PURPOSE}
              onCommit={(purpose) => patch({ purpose })}
            />
            <div className="field-columns">
              <TextField
                label="Version"
                value={settings.revision || "1.0"}
                onCommit={(revision) => patch({ revision })}
              />
              <TextField
                label="Stand"
                value={settings.status || "Entwurf"}
                onCommit={(status) => patch({ status })}
              />
            </div>
            <TextField
              label="Plannummer"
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
                      "Vorgaben geladen und im aktuellen Projekt übernommen.",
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
            <PrivacyNotice />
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
              Lokale Daten löschen
            </Button>
          </>
        )}
        {tab === "imprint" && <Imprint />}
        {tab === "sources" && (
          <>
            <p>
              Angaben zu den BBK-Zeichen, den Rufgruppenkarten und den
              verwendeten Bibliotheken findest du unter{" "}
              <button className="text-button" onClick={() => setTab("imprint")}>
                Quellen im Impressum
              </button>
              .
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
              Projektinformationen. Projektinformationen und Vorgaben verwenden
              dieselben Angaben. Änderungen gelten sofort für das Projekt und
              neue Projekte. Speichere die Vorgaben als Datei, um Kopfzeile,
              Logo und Anzeigeeinstellungen später gemeinsam zu laden. Die
              Druckvorschau enthält alle Planangaben oben und lässt den unteren
              Bereich für die Skizze frei.
            </p>
            <p>
              Strg/⌘+S: Projektdatei · Strg/⌘+Z: Rückgängig · Strg/⌘+Umschalt+Z:
              Wiederholen · Strg/⌘+D: Duplizieren · F: Gesamtansicht · Entf:
              Auswahl löschen. Mehrfachauswahl mit Strg/⌘ oder Umschalt.
            </p>
            <p className="small muted">
              FEplan 1.6.10 · React Flow, jsPDF, SVG2PDF, DOMPurify, idb, Zustand
              und weitere freie Bibliotheken. Vollständige Quellen und
              Lizenzhinweise im Projektverzeichnis.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}
