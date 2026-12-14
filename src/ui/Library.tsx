import { digitalRadioCard } from "../domain/radio-display";
import { matchesSymbol } from "../domain/symbol-search";
import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  GitBranch,
  Shapes,
  Radio,
  Star,
  FolderOpen,
  Upload,
  Plus,
  Search,
  Trash2,
  Download,
  Pencil,
  Layers,
  FilePlus2,
} from "lucide-react";
import {
  baseCatalog,
  mergeCatalog,
  filterCatalog,
  distinctCatalog,
  matchingCatalogIds,
  talkgroupKey,
} from "../domain/catalog";
import {
  childrenOf,
  kinds,
  uid,
  type OrganizationNode,
  type SymbolDefinition,
  type CatalogEntry,
} from "../domain/model";
import { useStore } from "../state/store";
import {
  filename,
  parseCatalog,
  parseProject,
  readTextFile,
  download,
  saveProject,
} from "../lib/files";
import { sanitizeSvg } from "../lib/sanitize";
import { SymbolBuilderDialog } from "./SymbolBuilderDialog";
import { Button, Check, Modal, TextField, Select } from "./common";
export type LibraryTab =
  "structure" | "symbols" | "catalog" | "favorites" | "templates" | "own";
const tabs = [
  { id: "structure", label: "Organisationsstruktur", icon: GitBranch },
  { id: "symbols", label: "Taktische Zeichen", icon: Shapes },
  { id: "catalog", label: "Rufgruppenkatalog", icon: Radio },
  { id: "favorites", label: "Rufgruppenfavoriten", icon: Star },
  { id: "templates", label: "Projektvorlagen", icon: FolderOpen },
  { id: "own", label: "Eigene Symbole", icon: Upload },
] as const;
export function Library({
  tab,
  onTab,
  symbols,
  catalog: rawCatalog,
}: {
  tab: LibraryTab;
  onTab: (t: LibraryTab) => void;
  symbols: SymbolDefinition[];
  catalog: CatalogEntry[];
}) {
  const project = useStore((s) => s.project),
    selected = useStore((s) => s.selected),
    preferences = useStore((s) => s.preferences),
    templates = useStore((s) => s.templates);
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState(""),
    [mode, setMode] = useState(""),
    [region, setRegion] = useState(""),
    [organization, setOrganization] = useState("");
  const [limit, setLimit] = useState(60),
    [collapsed, setCollapsed] = useState<Set<string>>(new Set()),
    [addKind, setAddKind] =
      useState<OrganizationNode["kind"]>("Einsatzabschnitt");
  const [editTalk, setEditTalk] = useState<CatalogEntry>();
  const [builderOpen, setBuilderOpen] = useState(false),
    [ownOnly, setOwnOnly] = useState(false),
    [recentTalkId, setRecentTalkId] = useState("");
  const catalog = ownOnly
    ? rawCatalog.filter((t) => t.own)
    : distinctCatalog(rawCatalog);
  const favoriteIds = new Set(preferences.favorites);
  const favoriteKeys = new Set(
    rawCatalog.filter((t) => favoriteIds.has(t.id)).map(talkgroupKey),
  );
  const isFavorite = (t: CatalogEntry) => favoriteKeys.has(talkgroupKey(t));
  const resetFilters = () => {
    setQuery("");
    setCategory("");
    setMode("");
    setRegion("");
    setOrganization("");
    setLimit(60);
    setOwnOnly(false);
  };
  useEffect(() => {
    resetFilters();
  }, [tab, project.id]);
  const input = useRef<HTMLInputElement>(null),
    catalogInput = useRef<HTMLInputElement>(null),
    templateInput = useRef<HTMLInputElement>(null);
  const selectedNode = project.nodes.find((n) => n.id === selected[0]);
  const switchTab = (next: LibraryTab) => {
    setQuery("");
    setCategory("");
    setLimit(60);
    onTab(next);
  };
  const search = (v: string) => {
    setQuery(v);
    setLimit(60);
  };
  const q = query.toLocaleLowerCase("de");
  const symbolList = symbols.filter(
    (s) =>
      (tab !== "own" || s.id.startsWith("own-")) &&
      (!category || s.category === category) &&
      matchesSymbol(s, query),
  );
  const scoped = filterCatalog(catalog, {
    mode,
    region: !mode || mode === "TMO" ? region : "",
  });
  const organizations = [
    ...new Set(
      scoped
        .flatMap((t) =>
          t.organizations?.length ? t.organizations : [t.organization],
        )
        .filter(Boolean),
    ),
  ].sort();
  const categories = [
    ...new Set(filterCatalog(scoped, { organization }).map((t) => t.category)),
  ].sort();
  useEffect(() => {
    if (organization && !organizations.includes(organization))
      setOrganization("");
  }, [mode, region]);
  useEffect(() => {
    setCategory("");
    setLimit(60);
  }, [mode, region, organization]);
  const talkList = filterCatalog(catalog, {
    query,
    mode,
    region: !mode || mode === "TMO" ? region : "",
    organization,
    category,
  })
    .filter(
      (t) => (tab !== "favorites" || isFavorite(t)) && (!ownOnly || t.own),
    )
    .sort(
      (a, b) =>
        Number(b.id === recentTalkId) - Number(a.id === recentTalkId) ||
        Number(isFavorite(b)) - Number(isFavorite(a)) ||
        a.name.localeCompare(b.name, "de", { numeric: true }),
    );
  function tree(id: string, depth: number): React.ReactNode {
    const n = project.nodes.find((n) => n.id === id);
    if (!n) return null;
    const children = childrenOf(project, id);
    const isCollapsed = collapsed.has(id);
    return (
      <div key={id}>
        <div
          className={`tree-row ${selected.includes(id) ? "active" : ""}`}
          style={{ paddingLeft: 8 + depth * 14 }}
        >
          <button
            className="tree-expand"
            aria-label={`${n.label} ${isCollapsed ? "aufklappen" : "zuklappen"}`}
            onClick={() =>
              setCollapsed((old) => {
                const next = new Set(old);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              })
            }
            disabled={!children.length}
          >
            {children.length ? (
              isCollapsed ? (
                <ChevronRight size={14} />
              ) : (
                <ChevronDown size={14} />
              )
            ) : (
              <span />
            )}
          </button>
          <button
            className="tree-name"
            onClick={(e) =>
              useStore
                .getState()
                .select(
                  e.metaKey || e.ctrlKey
                    ? [...new Set([...selected, id])]
                    : [id],
                )
            }
          >
            <span
              className={`tree-marker ${n.kind === "Fahrzeug" ? "vehicle" : n.kind.includes("leitung") || n.kind === "Leitstelle" ? "leadership" : ""}`}
            />
            <span>
              <strong>
                {n.number ? `${n.number}. ` : ""}
                {n.label}
              </strong>
              <small>
                {n.kind}
                {project.positions[id]?.fixed ? " · fixiert" : ""}
              </small>
            </span>
          </button>
        </div>
        {!isCollapsed && children.map((r) => tree(r.childId, depth + 1))}
      </div>
    );
  }
  async function importSymbols(files: FileList | null) {
    if (!files) return;
    try {
      const imported: SymbolDefinition[] = [];
      for (const file of Array.from(files)) {
        const svg = sanitizeSvg(await readTextFile(file, 1024 * 1024));
        imported.push({
          id: "own-" + uid(),
          label: file.name.replace(/\.svg$/i, ""),
          category: "Eigene Symbole",
          keywords: [],
          source: "Eigener Import: " + file.name,
          reference: "",
          license: "Eigene Nutzungsrechte prüfen",
          svg,
        });
      }
      useStore.getState().preferencesEdit((p) => p.symbols.push(...imported));
      useStore.getState().commit((p) => p.ownSymbols.push(...imported));
      useStore
        .getState()
        .notify(`${imported.length} eigene Zeichen importiert.`);
      switchTab("own");
    } catch (e) {
      useStore.getState().notify((e as Error).message);
    }
  }
  function chooseSymbol(s: SymbolDefinition) {
    if (!selectedNode) {
      useStore
        .getState()
        .notify(
          "Wähle zuerst ein Organisationselement im Baum oder in der Skizze.",
        );
      return;
    }
    useStore.getState().commit((p) => {
      p.nodes.find((n) => n.id === selectedNode.id)!.symbolId = s.id;
      if (s.id.startsWith("own-") && !p.ownSymbols.some((a) => a.id === s.id))
        p.ownSymbols.push(s);
    });
  }
  return (
    <aside className="left-sidebar">
      <nav className="sidebar-tabs" aria-label="Bibliotheksbereiche">
        {tabs.map((t) => (
          <button
            key={t.id}
            title={t.label}
            aria-label={t.label}
            className={tab === t.id ? "active" : ""}
            onClick={() => switchTab(t.id)}
          >
            <t.icon size={19} />
          </button>
        ))}
      </nav>
      <header className="library-heading">
        <span className="eyebrow">BIBLIOTHEK</span>
        <h2>{tabs.find((t) => t.id === tab)?.label}</h2>
      </header>
      {tab !== "templates" && (
        <div className="library-search">
          <Search size={16} />
          <input
            aria-label="Bibliothek durchsuchen"
            placeholder={
              tab === "structure"
                ? "Element suchen …"
                : tab === "catalog" || tab === "favorites"
                  ? "Name oder Kurzwahl …"
                  : "Zeichen suchen …"
            }
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
      )}
      <div className="library-scroll">
        {tab === "structure" && (
          <>
            <div className="library-shortcuts">
              <Button
                icon={Radio}
                className="full"
                onClick={() => switchTab("catalog")}
              >
                Rufgruppenkatalog öffnen
              </Button>
            </div>
            <div className="library-meta">
              <span>{project.nodes.length} Elemente</span>
              <button
                className="text-button"
                onClick={() => setCollapsed(new Set())}
              >
                Alle aufklappen
              </button>
            </div>
            {query
              ? project.nodes
                  .filter((n) =>
                    `${n.label} ${n.number} ${n.callsign}`
                      .toLowerCase()
                      .includes(q),
                  )
                  .map((n) => (
                    <button
                      className="search-node"
                      key={n.id}
                      onClick={() => useStore.getState().select([n.id])}
                    >
                      {n.label}
                      <small>{n.kind}</small>
                    </button>
                  ))
              : project.nodes
                  .filter((n) => !parentOfId(n.id))
                  .map((n) => tree(n.id, 0))}
            {!project.nodes.length && (
              <p className="panel-empty">
                Füge das erste Organisationselement hinzu.
              </p>
            )}
          </>
        )}
        {(tab === "symbols" || tab === "own") && (
          <>
            <div className="library-filter">
              <Select
                label="Kategorie"
                value={category}
                onChange={(v) => {
                  setCategory(v);
                  setLimit(60);
                }}
              >
                <option value="">Alle Kategorien</option>
                {[
                  ...new Set(
                    symbols
                      .filter((s) => tab !== "own" || s.id.startsWith("own-"))
                      .map((s) => s.category),
                  ),
                ]
                  .sort()
                  .map((c) => (
                    <option key={c}>{c}</option>
                  ))}
              </Select>
              <p className="small muted">
                {symbolList.length} Zeichen ·{" "}
                {selectedNode
                  ? `Zuweisen: ${selectedNode.label}`
                  : "Zuerst ein Element auswählen"}
              </p>
            </div>
            <div className="symbol-grid">
              {symbolList.slice(0, limit).map((s) => (
                <div className="symbol-tile-wrap" key={s.id}>
                  <button
                    className={`symbol-tile ${selectedNode?.symbolId === s.id ? "active" : ""}`}
                    title={`${s.reference} ${s.label}`}
                    onClick={() => chooseSymbol(s)}
                  >
                    <img
                      alt=""
                      loading="lazy"
                      src={
                        "data:image/svg+xml;charset=utf-8," +
                        encodeURIComponent(s.svg)
                      }
                    />
                    <span>{s.label}</span>
                    <small>{s.reference || "Eigenes Zeichen"}</small>
                  </button>
                  {tab === "own" && (
                    <button
                      className="symbol-delete"
                      title="Eigenes Zeichen entfernen"
                      aria-label={`${s.label} entfernen`}
                      onClick={() => {
                        if (project.nodes.some((n) => n.symbolId === s.id)) {
                          useStore
                            .getState()
                            .notify(
                              "Dieses Zeichen wird im Projekt verwendet. Zuerst ein anderes Zeichen zuweisen.",
                            );
                          return;
                        }
                        useStore.getState().preferencesEdit((p) => {
                          p.symbols = p.symbols.filter((a) => a.id !== s.id);
                        });
                        useStore.getState().commit((p) => {
                          p.ownSymbols = p.ownSymbols.filter(
                            (a) => a.id !== s.id,
                          );
                        });
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {symbolList.length > limit && (
              <Button
                className="load-more"
                onClick={() => setLimit((n) => n + 60)}
              >
                Weitere Zeichen anzeigen
              </Button>
            )}
            {!symbolList.length && (
              <p className="panel-empty">Keine passenden Zeichen gefunden.</p>
            )}
            <p className="library-source">
              BBK/BABZ · überarbeitete Empfehlung. Quellen und Stand in den
              Einstellungen.
            </p>
          </>
        )}
        {(tab === "catalog" || tab === "favorites") && (
          <>
            <div className="library-filter">
              <Check
                label="Nur eigene Rufgruppen"
                checked={ownOnly}
                onChange={setOwnOnly}
              />
              <button className="text-button" onClick={resetFilters}>
                Alle Filter zurücksetzen
              </button>
              <div className="field-columns">
                <Select
                  label="Betriebsart"
                  value={mode}
                  onChange={(v) => {
                    setMode(v);
                    setCategory("");
                    if (v && v !== "TMO") setRegion("");
                  }}
                >
                  <option value="">Alle</option>
                  {[
                    "TMO",
                    "DMO",
                    "TMOa",
                    "Telefon",
                    "Mobiltelefon",
                    "Analogfunk",
                    "Sonstige",
                  ].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </Select>
                <Select
                  label="Kategorie"
                  value={category}
                  onChange={setCategory}
                >
                  <option value="">Alle</option>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div className="catalog-scope">
                {(!mode || mode === "TMO") && (
                  <Select label="Region" value={region} onChange={setRegion}>
                    <option value="">Alle</option>
                    {[
                      ...new Set(
                        catalog
                          .filter((t) => t.mode === "TMO")
                          .flatMap((t) => [t.region, ...(t.regions || [])])
                          .filter(Boolean),
                      ),
                    ].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                )}
                <Select
                  label="Organisation"
                  value={organization}
                  onChange={setOrganization}
                >
                  <option value="">Alle</option>
                  {organizations.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </div>
            </div>
            {talkList.slice(0, limit).map((t) => {
              const card = digitalRadioCard(t, t);
              return (
                <div className="talkgroup-item" key={t.id}>
                  <button
                    className="favorite"
                    title={
                      isFavorite(t)
                        ? "Favorit entfernen"
                        : "Als Favorit markieren"
                    }
                    aria-label={`${t.name} als Favorit umschalten`}
                    onClick={() =>
                      useStore.getState().preferencesEdit((p) => {
                        const ids = matchingCatalogIds(rawCatalog, t);
                        p.favorites = ids.some((id) => p.favorites.includes(id))
                          ? p.favorites.filter((id) => !ids.includes(id))
                          : [...p.favorites, t.id];
                      })
                    }
                  >
                    <Star
                      size={16}
                      fill={isFavorite(t) ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    className="talkgroup-select"
                    title={`${t.source}\n${t.note}`}
                    onClick={() =>
                      useStore.getState().assignTalk({
                        name: t.name,
                        mode: t.mode,
                        catalogId: t.id,
                        ...(t.quickDial && { quickDial: t.quickDial }),
                      })
                    }
                  >
                    {card ? (
                      <div
                        className="digital-radio-card"
                        style={{ backgroundColor: card.fill }}
                      >
                        <div className="digital-radio-context">
                          {t.displayName || `${t.mode} · ${t.category}`}
                        </div>
                        <strong>{t.name}</strong>
                        {(card.badges.length > 0 || card.quickDial) && (
                          <div className="digital-radio-details">
                            {card.badges.length > 0 && (
                              <div
                                className="digital-radio-audience"
                                aria-label="Nutzerkreis"
                              >
                                {card.badges.map((badge) => (
                                  <span
                                    key={badge.label}
                                    style={{
                                      backgroundColor: badge.color,
                                      color: badge.ink,
                                    }}
                                  >
                                    {badge.label}
                                  </span>
                                ))}
                              </div>
                            )}
                            {card.quickDial && (
                              <small className="digital-radio-dial">
                                Kurzwahl {card.quickDial}
                              </small>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <strong>{t.name}</strong>
                        {t.displayName && <span>{t.displayName}</span>}
                        <span>
                          {t.mode} ·{" "}
                          {t.quickDial ? `KW ${t.quickDial}` : t.category}
                        </span>
                      </>
                    )}
                  </button>
                  {t.own && (
                    <Button
                      icon={Pencil}
                      aria-label={`${t.name} bearbeiten`}
                      onClick={() => setEditTalk(structuredClone(t))}
                    />
                  )}
                </div>
              );
            })}
            {talkList.length > limit && (
              <Button
                className="load-more"
                onClick={() => setLimit((n) => n + 60)}
              >
                Weitere Rufgruppen anzeigen
              </Button>
            )}
            {!talkList.length && (
              <p className="panel-empty">
                {tab === "favorites"
                  ? "Markiere häufig verwendete Rufgruppen mit dem Stern."
                  : "Keine passenden Rufgruppen."}
              </p>
            )}
          </>
        )}
        {tab === "templates" && (
          <>
            <div className="template-intro">
              <Layers size={26} />
              <h3>Bewährte Strukturen wiederverwenden</h3>
              <p>Vorlagen enthalten Organisation, Kommunikation und Layout.</p>
              <Button
                icon={Plus}
                className="primary full"
                onClick={() => {
                  const name = window.prompt(
                    "Name der Vorlage",
                    project.metadata.title,
                  );
                  if (name?.trim())
                    useStore.getState().templatesEdit((ts) =>
                      ts.push({
                        id: uid(),
                        name: name.trim(),
                        project: structuredClone(project),
                        updated: new Date().toISOString(),
                      }),
                    );
                }}
              >
                Aktuelles Projekt als Vorlage
              </Button>
            </div>
            {templates.map((t) => (
              <div className="template-card" key={t.id}>
                <strong>{t.name}</strong>
                <span>
                  {t.project.nodes.length} Elemente ·{" "}
                  {new Date(t.updated).toLocaleDateString("de-DE")}
                </span>
                <Button
                  icon={FolderOpen}
                  className="full"
                  onClick={() => {
                    if (
                      !window.confirm(
                        "Vorlage als neues Projekt öffnen? Sichere das aktuelle Projekt bei Bedarf vorher als Datei.",
                      )
                    )
                      return;
                    const copy = structuredClone(t.project);
                    copy.id = uid();
                    copy.metadata.created = new Date().toISOString();
                    copy.metadata.modified = copy.metadata.created;
                    useStore.getState().load(copy);
                  }}
                >
                  Unabhängige Kopie öffnen
                </Button>
                <div className="button-row">
                  <Button
                    icon={Pencil}
                    title="Vorlage umbenennen"
                    onClick={() => {
                      const name = window.prompt("Neuer Vorlagenname", t.name);
                      if (name?.trim())
                        useStore.getState().templatesEdit((ts) => {
                          ts.find((a) => a.id === t.id)!.name = name.trim();
                        });
                    }}
                  />
                  <Button
                    icon={Download}
                    title="Vorlage exportieren"
                    onClick={() => saveProject(t.project)}
                  />
                  <Button
                    title="Mit aktuellem Projekt aktualisieren"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Vorlage „${t.name}“ mit dem aktuellen Projekt ersetzen?`,
                        )
                      )
                        useStore.getState().templatesEdit((ts) => {
                          const a = ts.find((a) => a.id === t.id)!;
                          a.project = structuredClone(project);
                          a.updated = new Date().toISOString();
                        });
                    }}
                  >
                    Aktualisieren
                  </Button>
                  <Button
                    icon={Trash2}
                    title="Vorlage löschen"
                    onClick={() => {
                      if (window.confirm(`Vorlage „${t.name}“ löschen?`))
                        useStore.getState().templatesEdit((ts) => {
                          const i = ts.findIndex((a) => a.id === t.id);
                          ts.splice(i, 1);
                        });
                    }}
                  />
                </div>
              </div>
            ))}
            <Button
              icon={Upload}
              className="load-more"
              onClick={() => templateInput.current?.click()}
            >
              Vorlage importieren
            </Button>
          </>
        )}
      </div>
      <footer className="library-footer">
        {tab === "own" && (
          <Button
            className="primary full"
            onClick={() => setBuilderOpen(true)}
            disabled={!symbols.some((s) => s.reference === "1.1")}
          >
            Taktischer Zeichengenerator
          </Button>
        )}
        {tab === "structure" ? (
          <>
            <select
              aria-label="Typ des neuen Elements"
              value={addKind}
              onChange={(e) =>
                setAddKind(e.target.value as OrganizationNode["kind"])
              }
            >
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <Button
              icon={Plus}
              className="primary full"
              onClick={() => useStore.getState().addNode(addKind)}
            >
              {selectedNode ? "Unterelement hinzufügen" : "Element hinzufügen"}
            </Button>
          </>
        ) : tab === "own" ? (
          <Button
            icon={Upload}
            className="full"
            onClick={() => input.current?.click()}
          >
            Eigene SVGs importieren
          </Button>
        ) : tab === "catalog" || tab === "favorites" ? (
          <>
            <Button
              icon={Plus}
              className="full"
              onClick={() =>
                setEditTalk({
                  id: "own-" + uid(),
                  name: "",
                  mode: "TMO",
                  category: "Eigene Rufgruppen",
                  region: "",
                  organization: "",
                  quickDial: "",
                  source: "Eigener Eintrag",
                  note: "",
                  own: true,
                })
              }
            >
              Eigene Rufgruppe
            </Button>
            <div className="button-row">
              <Button
                icon={Upload}
                onClick={() => catalogInput.current?.click()}
              >
                Import
              </Button>
              <Button
                icon={Download}
                onClick={() =>
                  download(
                    JSON.stringify(
                      {
                        ...baseCatalog,
                        title: "FEplan – Katalogexport",
                        entries: catalog,
                      },
                      null,
                      2,
                    ),
                    "feplan-rufgruppen.json",
                  )
                }
              >
                Export
              </Button>
            </div>
          </>
        ) : (
          <Button
            icon={FilePlus2}
            className="full"
            onClick={() => {
              if (
                window.confirm(
                  "Fiktive Musterplanung öffnen? Aktuelles Projekt vorher bei Bedarf exportieren.",
                )
              )
                useStore.getState().newProject(true);
            }}
          >
            Musterplanung öffnen
          </Button>
        )}
      </footer>
      <input
        ref={input}
        hidden
        type="file"
        accept=".svg,image/svg+xml"
        multiple
        onChange={(e) => {
          void importSymbols(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={catalogInput}
        hidden
        type="file"
        accept=".json,.csv"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            const imported = parseCatalog(
              await readTextFile(file),
              file.name.toLowerCase().endsWith(".csv"),
            );
            useStore.getState().preferencesEdit((p) => {
              p.entries = mergeCatalog(p.entries, imported.entries);
            });
            useStore
              .getState()
              .notify(
                `${imported.entries.length} Rufgruppeneinträge importiert; Favoriten bleiben erhalten.`,
              );
          } catch {
            useStore
              .getState()
              .notify(
                "Der Katalog entspricht nicht dem JSON-/CSV-Format. Siehe Dokumentation.",
              );
          }
        }}
      />
      <input
        ref={templateInput}
        hidden
        type="file"
        accept=".json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            const p = parseProject(await readTextFile(file));
            useStore.getState().templatesEdit((ts) =>
              ts.push({
                id: uid(),
                name: p.metadata.title,
                project: p,
                updated: new Date().toISOString(),
              }),
            );
          } catch (err) {
            useStore.getState().notify((err as Error).message);
          }
        }}
      />
      {builderOpen && (
        <SymbolBuilderDialog onClose={() => setBuilderOpen(false)} />
      )}
      {editTalk && (
        <Modal title="Eigene Rufgruppe" onClose={() => setEditTalk(undefined)}>
          <div className="modal-body">
            <label className="field">
              <span>Rufgruppenname</span>
              <input
                aria-label="Rufgruppenname"
                value={editTalk.name}
                onChange={(e) =>
                  setEditTalk({ ...editTalk, name: e.target.value })
                }
              />
            </label>
            <Select
              label="Kommunikationsart"
              value={editTalk.mode}
              onChange={(mode) =>
                setEditTalk({ ...editTalk, mode: mode as CatalogEntry["mode"] })
              }
            >
              {[
                "TMO",
                "DMO",
                "TMOa",
                "Telefon",
                "Mobiltelefon",
                "Analogfunk",
                "Sonstige",
              ].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </Select>
            {(
              [
                "quickDial",
                "category",
                "region",
                "organization",
                "note",
              ] as const
            ).map((key, i) => (
              <TextField
                key={key}
                label={
                  [
                    "Kurzwahl",
                    "Kategorie",
                    "Region",
                    "Organisation",
                    "Hinweis",
                  ][i]
                }
                value={editTalk[key]}
                onCommit={(value) =>
                  setEditTalk((v) => v && { ...v, [key]: value })
                }
              />
            ))}
            <div className="button-row">
              <Button
                className="primary"
                disabled={!editTalk.name.trim()}
                onClick={() => {
                  const original = preferences.entries.find(
                    (t) => t.id === editTalk.id,
                  );
                  const duplicate = rawCatalog.find(
                    (t) =>
                      t.id !== editTalk.id &&
                      talkgroupKey(t) === talkgroupKey(editTalk),
                  );
                  if (
                    duplicate &&
                    (!original ||
                      talkgroupKey(original) !== talkgroupKey(editTalk))
                  ) {
                    useStore
                      .getState()
                      .notify(
                        `Diese Rufgruppe ist bereits als „${duplicate.name}“ im Katalog vorhanden.`,
                      );
                    return;
                  }
                  useStore.getState().preferencesEdit((p) => {
                    p.entries = mergeCatalog(p.entries, [
                      { ...editTalk, own: true },
                    ]);
                  });
                  resetFilters();
                  setRecentTalkId(editTalk.id);
                  onTab("catalog");
                  useStore
                    .getState()
                    .notify(
                      `Rufgruppe „${editTalk.name}“ gespeichert. Zum Zuweisen den Eintrag im Katalog anklicken.`,
                    );
                  setEditTalk(undefined);
                }}
              >
                Rufgruppe speichern
              </Button>
              {preferences.entries.some((t) => t.id === editTalk.id) && (
                <Button
                  className="danger-text"
                  onClick={() => {
                    useStore.getState().preferencesEdit((p) => {
                      p.entries = p.entries.filter((t) => t.id !== editTalk.id);
                    });
                    setEditTalk(undefined);
                  }}
                >
                  Löschen
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </aside>
  );
  function parentOfId(id: string) {
    return project.hierarchy.some((r) => r.childId === id);
  }
}
