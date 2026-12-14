import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import {
  FilePlus2,
  FolderOpen,
  Save,
  Undo2,
  Redo2,
  GitBranch,
  Printer,
  Download,
  Settings,
  CheckCircle2,
  AlertTriangle,
  HardDrive,
  PanelRightOpen,
  Radio,
  Network,
  Copy,
  BookmarkPlus,
  X,
} from "lucide-react";
import { allSymbols } from "./domain/symbols";
import { baseCatalog, mergeCatalog } from "./domain/catalog";
import { validateProject } from "./domain/validation";
import { autoLayout } from "./domain/layout";
import { uid } from "./domain/model";
import {
  loadPreferences,
  loadSession,
  loadTemplates,
  saveSession,
} from "./lib/db";
import { parseProject, readTextFile, saveProject } from "./lib/files";
import { activateUpdate } from "./lib/pwa";
import { buildScene } from "./render/scene";
import { useStore } from "./state/store";
import { Library, type LibraryTab } from "./ui/Library";
import { Diagram } from "./ui/Diagram";
import { CommunicationDialog } from "./ui/CommunicationDialog";
import { Inspector } from "./ui/Inspector";
import { PrintDialog } from "./ui/PrintDialog";
import { SettingsDialog } from "./ui/SettingsDialog";
import { Imprint } from "./ui/LegalNotice";
import { Button, Modal } from "./ui/common";

let writeQueue = Promise.resolve();
export default function App() {
  const state = useStore(),
    project = state.project;
  const [tab, setTab] = useState<LibraryTab>("structure"),
    [leftOpen, setLeftOpen] = useState(true),
    [rightOpen, setRightOpen] = useState(true);
  const [dialog, setDialog] = useState<
    "print" | "settings" | "imprint" | "privacy" | "validation" | "new" | null
  >(null);
  const [offline, setOffline] = useState(!navigator.onLine);
  const fileInput = useRef<HTMLInputElement>(null);
  const clipboard = useRef<string[]>([]);
  const closeDialog = useCallback(() => setDialog(null), []);
  const symbols = useMemo(
    () =>
      allSymbols([
        ...project.ownSymbols,
        ...state.preferences.symbols.filter(
          (a) => !project.ownSymbols.some((b) => b.id === a.id),
        ),
      ]),
    [project.ownSymbols, state.preferences.symbols],
  );
  const catalog = useMemo(
    () => mergeCatalog(baseCatalog.entries, state.preferences.entries),
    [state.preferences.entries],
  );
  const scene = useMemo(() => buildScene(project, symbols), [project, symbols]);
  const findings = useMemo(
    () => validateProject(project, symbols, catalog, scene),
    [project, symbols, catalog, scene],
  );
  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      loadSession(),
      loadPreferences(),
      loadTemplates(),
    ]).then((results) => {
      if (!active) return;
      const [session, preferences, templates] = results;
      if (preferences.status === "fulfilled")
        useStore.setState({ preferences: preferences.value });
      if (templates.status === "fulfilled")
        useStore.setState({ templates: templates.value });
      if (session.status === "fulfilled" && session.value) {
        useStore.getState().load(session.value);
        useStore
          .getState()
          .notify("Letzte lokal gespeicherte Sitzung wiederhergestellt.");
      }
      useStore.setState({ hydrated: true });
      useStore.getState().syncSettings();
      if (results.some((r) => r.status === "rejected"))
        useStore
          .getState()
          .notify(
            "Ein Teil der lokalen Daten konnte nicht geladen werden. Projektdateien können weiterhin geöffnet und exportiert werden.",
          );
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!state.hydrated) return;
    useStore.setState({ saveState: "Änderungen werden gespeichert …" });
    const timer = setTimeout(() => {
      writeQueue = writeQueue
        .catch(() => {})
        .then(async () => {
          if (!useStore.getState().hydrated) return;
          try {
            await saveSession(project);
            if (useStore.getState().project === project)
              useStore.setState({
                saveState: `Lokal gespeichert · ${new Date().toLocaleTimeString("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" })}`,
              });
          } catch {
            useStore.setState({
              saveState: "Speicherfehler – bitte Projektdatei sichern",
            });
          }
        });
    }, 350);
    return () => clearTimeout(timer);
  }, [project, state.hydrated]);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const save = () => {
      const s = useStore.getState();
      if (s.hydrated) {
        writeQueue = writeQueue
          .catch(() => {})
          .then(() => saveSession(s.project));
      }
    };
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener("pagehide", save);
    };
  }, []);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      const edit = (e.target as HTMLElement)?.closest(
        'input,textarea,select,[contenteditable="true"]',
      );
      const cmd = e.metaKey || e.ctrlKey;
      if (cmd && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveProject(useStore.getState().project);
        return;
      }
      if (edit || dialog) return;
      const s = useStore.getState();
      if (cmd && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? s.redo() : s.undo();
      }
      if (cmd && e.key.toLowerCase() === "y") {
        e.preventDefault();
        s.redo();
      }
      if (cmd && e.key.toLowerCase() === "d") {
        e.preventDefault();
        s.duplicate();
      }
      if (cmd && e.key.toLowerCase() === "c" && s.selected.length) {
        e.preventDefault();
        clipboard.current = [...s.selected];
        s.notify("Auswahl kopiert. Strg/⌘+V erstellt eine Kopie.");
      }
      if (cmd && e.key.toLowerCase() === "v" && clipboard.current.length) {
        e.preventDefault();
        s.duplicate(
          clipboard.current.filter((id) =>
            s.project.nodes.some((n) => n.id === id),
          ),
        );
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        s.deleteSelected();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [dialog]);
  const openLibrary = (t: LibraryTab) => {
    setLeftOpen(true);
    setTab(t);
  };
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark">
            {project.metadata.logo ? (
              <img src={project.metadata.logo} alt="Logo der Einheit" />
            ) : (
              <Network size={25} />
            )}
          </div>
          <div>
            <strong className="app-brand">FEplan</strong>
            <small className="unit-brand">
              {project.metadata.service || "Einheit / Dienststelle"}
            </small>
          </div>
        </div>
        <div className="header-document">
          <strong>{project.metadata.title}</strong>
          <span>
            {project.metadata.status || "Entwurf"} · Version{" "}
            {project.metadata.revision}
          </span>
        </div>
        <div className="header-local">
          {state.updateReady && (
            <Button
              onClick={async () => {
                saveProject(project);
                try {
                  await saveSession(project);
                } catch {}
                await activateUpdate();
              }}
            >
              Projekt sichern & aktualisieren
            </Button>
          )}
          <HardDrive size={15} />
          <span>
            {offline
              ? "Offline"
              : state.offlineReady
                ? "Offline bereit"
                : "Lokale Verarbeitung"}
          </span>
        </div>
        <Button
          icon={Settings}
          aria-label="Einstellungen öffnen"
          title="Einstellungen"
          onClick={() => setDialog("settings")}
        />
      </header>
      <div className="main-toolbar">
        <div className="toolbar-group">
          <Button icon={FilePlus2} onClick={() => setDialog("new")}>
            Neu
          </Button>
          <Button icon={FolderOpen} onClick={() => fileInput.current?.click()}>
            Öffnen
          </Button>
          <Button
            icon={Save}
            title="Projektdatei herunterladen (Strg/⌘+S)"
            onClick={() => saveProject(project)}
          >
            Speichern
          </Button>
          <Button
            icon={BookmarkPlus}
            title="Als Vorlage speichern"
            aria-label="Als Vorlage speichern"
            onClick={() => {
              const name = window.prompt(
                "Name der Vorlage",
                project.metadata.title,
              );
              if (name?.trim()) {
                state.templatesEdit((ts) =>
                  ts.push({
                    id: uid(),
                    name: name.trim(),
                    project: structuredClone(project),
                    updated: new Date().toISOString(),
                  }),
                );
                openLibrary("templates");
              }
            }}
          />
          <Button
            icon={FolderOpen}
            title="Vorlagen öffnen"
            aria-label="Vorlagen öffnen"
            onClick={() => openLibrary("templates")}
          />
        </div>
        <div className="toolbar-group">
          <Button
            icon={Undo2}
            disabled={!state.past.length}
            aria-label="Rückgängig"
            title="Rückgängig (Strg/⌘+Z)"
            onClick={state.undo}
          />
          <Button
            icon={Redo2}
            disabled={!state.future.length}
            aria-label="Wiederholen"
            title="Wiederholen (Strg/⌘+Umschalt+Z)"
            onClick={state.redo}
          />
        </div>
        <div className="toolbar-group">
          <Button
            icon={GitBranch}
            onClick={() => {
              state.commit((p) => {
                p.positions = autoLayout(p);
              });
              useStore.setState((s) => ({
                layoutVersion: s.layoutVersion + 1,
              }));
            }}
          >
            Automatisch anordnen
          </Button>
          <Button
            icon={Radio}
            aria-label="Kommunikationsverbindung hinzufügen"
            title="Kommunikationsverbindung hinzufügen"
            onClick={() => state.addCommunication()}
          />
        </div>
        <div className="toolbar-spacer" />
        <span
          className={`save-status ${state.saveState.includes("fehler") ? "error" : ""}`}
          role="status"
        >
          {state.saveState.startsWith("Lokal") ? (
            <CheckCircle2 size={14} />
          ) : (
            <HardDrive size={14} />
          )}
          <span>{state.saveState}</span>
        </span>
        <div className="toolbar-group last">
          <Button icon={Printer} onClick={() => setDialog("print")}>
            Druckvorschau
          </Button>
          <Button
            className="primary"
            icon={Download}
            onClick={() => setDialog("print")}
          >
            Export
          </Button>
        </div>
      </div>
      <div className="workspace-heading">
        <div className="view-tabs" role="group" aria-label="Ansicht">
          <button
            className={project.view.mode === "radio" ? "active" : ""}
            onClick={() =>
              state.commit((p) => {
                p.view.mode = "radio";
              })
            }
          >
            <Radio size={15} />
            Funkskizze
          </button>
          <button
            className={project.view.mode === "organization" ? "active" : ""}
            onClick={() =>
              state.commit((p) => {
                p.view.mode = "organization";
              })
            }
          >
            <GitBranch size={15} />
            Organigramm
          </button>
        </div>
        <span className="workspace-note">
          {project.metadata.status.toLowerCase().includes("fiktiv") && (
            <span className="sample-badge">Fiktive Musterplanung</span>
          )}
          <span>Alle Änderungen bleiben auf diesem Gerät.</span>
        </span>
        {!rightOpen && (
          <Button icon={PanelRightOpen} onClick={() => setRightOpen(true)}>
            Eigenschaften
          </Button>
        )}
      </div>
      <main
        className={`workspace ${!leftOpen ? "left-closed" : ""} ${!rightOpen ? "right-closed" : ""}`}
      >
        {leftOpen && (
          <Library
            tab={tab}
            onTab={setTab}
            symbols={symbols}
            catalog={catalog}
          />
        )}
        <ReactFlowProvider>
          <Diagram scene={scene} toggleLeft={() => setLeftOpen((v) => !v)} />
        </ReactFlowProvider>
        {rightOpen && (
          <Inspector
            onSymbols={() => openLibrary("symbols")}
            onCatalog={() => openLibrary("catalog")}
            onClose={() => setRightOpen(false)}
          />
        )}
      </main>
      <footer className="status-bar">
        <span>
          {project.nodes.length} Elemente <i /> {project.communications.length}{" "}
          Kommunikationsgruppen <i /> {project.print.paper} ·{" "}
          {project.print.orientation === "landscape" ? "quer" : "hoch"}
        </span>
        <button
          className={findings.length ? "findings-button" : "valid-button"}
          onClick={() => setDialog("validation")}
        >
          {findings.length ? (
            <AlertTriangle size={14} />
          ) : (
            <CheckCircle2 size={14} />
          )}
          <span>
            {findings.length
              ? `${findings.length} Hinweise`
              : "Struktur geprüft"}
          </span>
        </button>
        <nav className="legal-links" aria-label="Rechtliche Informationen">
          <button
            type="button"
            className="text-button"
            onClick={() => setDialog("imprint")}
          >
            Impressum
          </button>
          <button
            type="button"
            className="text-button"
            onClick={() => setDialog("privacy")}
          >
            Datenschutz
          </button>
        </nav>
      </footer>
      <input
        ref={fileInput}
        hidden
        type="file"
        accept=".json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            const p = parseProject(await readTextFile(file));
            if (
              !window.confirm(
                "Projektdatei öffnen und aktuelle Sitzung ersetzen? Sichere sie bei Bedarf vorher als Datei.",
              )
            )
              return;
            state.load(p);
            state.notify("Projekt vollständig geöffnet.");
          } catch (e) {
            state.notify((e as Error).message);
          }
        }}
      />
      {state.toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} />
          <span>{state.toast}</span>
          <button
            aria-label="Meldung schließen"
            onClick={() => useStore.setState({ toast: "" })}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {state.communicationDraftSource !== null && <CommunicationDialog />}
      {dialog === "print" && (
        <PrintDialog scene={scene} onClose={closeDialog} />
      )}
      {(dialog === "settings" || dialog === "privacy") && (
        <SettingsDialog
          key={dialog}
          onClose={closeDialog}
          onImprint={() => setDialog("imprint")}
          initialTab={dialog === "privacy" ? "privacy" : "defaults"}
        />
      )}
      {dialog === "imprint" && (
        <Modal title="Impressum" onClose={closeDialog}>
          <div className="modal-body settings-body">
            <Imprint />
          </div>
        </Modal>
      )}
      {dialog === "new" && (
        <Modal title="Neues Projekt" onClose={closeDialog}>
          <div className="modal-body">
            <p>
              Exportiere das aktuelle Projekt bei Bedarf vorher als Datei. Die
              neue Planung ersetzt die automatisch gespeicherte Sitzung.
            </p>
            <Button
              className="full primary project-choice"
              icon={FilePlus2}
              onClick={() => {
                state.newProject();
                setDialog(null);
              }}
            >
              Leeres Projekt anlegen
            </Button>
            <Button
              className="full project-choice"
              icon={GitBranch}
              onClick={() => {
                state.newProject(true);
                setDialog(null);
              }}
            >
              Fiktive Musterplanung laden
            </Button>
            <Button
              className="full"
              icon={Copy}
              onClick={() => {
                const copy = structuredClone(project);
                copy.id = uid();
                copy.metadata.title += " (Kopie)";
                copy.metadata.created = new Date().toISOString();
                state.load(copy);
                setDialog(null);
              }}
            >
              Aktuelles Projekt duplizieren
            </Button>
          </div>
        </Modal>
      )}
      {dialog === "validation" && (
        <Modal title="Prüfhinweise" onClose={closeDialog}>
          <div className="modal-body">
            <p className="muted">
              Hinweise unterstützen die Planung. Sie verhindern keine
              Bearbeitung und ersetzen keine fachliche Freigabe.
            </p>
            {!findings.length && (
              <div className="notice">
                <CheckCircle2 size={20} />
                <span>
                  Keine strukturellen oder grafischen Probleme gefunden.
                </span>
              </div>
            )}
            {findings.map((f) => (
              <button
                className="finding-row"
                key={f.id}
                onClick={() => {
                  if (f.nodeId) state.select([f.nodeId]);
                  if (f.communicationId) state.selectComm(f.communicationId);
                  setDialog(null);
                }}
              >
                <AlertTriangle size={16} />
                <span>{f.text}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
