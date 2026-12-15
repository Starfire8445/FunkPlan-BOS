import { useId } from "react";
import { compareNodes, isCommandVehicle } from "../domain/ordering";
import {
  analogName,
  analogSetting,
  analogSettings,
  type AnalogSetting,
} from "../domain/analog-settings";
import { strengthParts, strengthText } from "../domain/strength";
import { AreaEditor } from "./AreaEditor";
import { LogoControl } from "./LogoControl";
import {
  Copy,
  Plus,
  Trash2,
  Radio,
  PanelRightClose,
  LockKeyhole,
  Image,
} from "lucide-react";
import {
  childrenOf,
  descendants,
  kinds,
  modes,
  parentOf,
  uid,
  type OrganizationNode,
  type Talkgroup,
  type Project,
} from "../domain/model";
import { defaultSymbol } from "../domain/symbols";
import { autoLayout } from "../domain/layout";
import { useStore } from "../state/store";
import { Button, Check, Section, Select, TextField } from "./common";

export function TalkEditor({
  value,
  onChange,
  onCatalog,
}: {
  value: Talkgroup[];
  onChange: (v: Talkgroup[]) => void;
  onCatalog: () => void;
}) {
  return (
    <div className="talk-editor">
      {value.map((t, i) => (
        <div className="talk-editor-row" key={i}>
          <div className="talk-row-top">
            <select
              aria-label={`Kommunikationsart ${i + 1}`}
              value={t.mode}
              onChange={(e) =>
                onChange(
                  value.map((a, j) =>
                    i === j
                      ? {
                          ...a,
                          mode: e.target.value as Talkgroup["mode"],
                          catalogId: undefined,
                          quickDial: undefined,
                          cardDetails: undefined,
                        }
                      : a,
                  ),
                )
              }
            >
              {modes.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <Button
              icon={Trash2}
              aria-label={`Rufgruppe ${i + 1} entfernen`}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
            />
          </div>
          <TextField
            label={`Rufgruppe / Erreichbarkeit ${i + 1}`}
            value={t.name}
            onCommit={(name) =>
              onChange(
                value.map((a, j) =>
                  i === j
                    ? {
                        ...a,
                        name,
                        catalogId: undefined,
                        quickDial: undefined,
                        cardDetails: undefined,
                      }
                    : a,
                ),
              )
            }
          />
          {t.mode === "Analogfunk" && (
            <Select
              label={`Betriebsart / Bandlage ${i + 1}`}
              value={analogSetting(t.name)}
              onChange={(setting) =>
                onChange(
                  value.map((a, j) =>
                    i === j
                      ? {
                          ...a,
                          name: analogName(
                            a.name,
                            setting as AnalogSetting | "",
                          ),
                          catalogId: undefined,
                        }
                      : a,
                  ),
                )
              }
            >
              <option value="">Nicht festgelegt</option>
              {Object.entries(analogSettings).map(([key, label]) => (
                <option key={key} value={key}>
                  {key} · {label}
                </option>
              ))}
            </Select>
          )}
        </div>
      ))}
      <div className="button-row">
        <Button
          icon={Plus}
          disabled={value.length >= 3}
          onClick={() => onChange([...value, { mode: "TMO", name: "" }])}
        >
          Freie Eingabe
        </Button>
        <Button icon={Radio} disabled={value.length >= 3} onClick={onCatalog}>
          Katalog
        </Button>
      </div>
    </div>
  );
}
function NodeInspector({
  node: n,
  onSymbols,
  onCatalog,
}: {
  node: OrganizationNode;
  onSymbols: () => void;
  onCatalog: () => void;
}) {
  const project = useStore((s) => s.project);
  const commit = useStore((s) => s.commit);
  const totalStrengthId = useId();
  const parent = parentOf(project, n.id);
  const patch = (data: Partial<OrganizationNode>, layout = false) =>
    commit((p) => {
      const node = p.nodes.find((a) => a.id === n.id);
      if (node) Object.assign(node, data);
    }, layout);
  const excluded = new Set(descendants(project, n.id));
  const siblings = parent
    ? childrenOf(project, parent.parentId).filter(
        (r) => r.placement === parent.placement,
      )
    : [];
  const siblingIndex = siblings.findIndex((r) => r.childId === n.id);
  const canMove = (delta: number) => {
    const other = project.nodes.find(
      (a) => a.id === siblings[siblingIndex + delta]?.childId,
    );
    return !!other && compareNodes(n, other) === 0;
  };
  const move = (delta: number) => {
    if (!canMove(delta)) return;
    const reordered = [...siblings];
    [reordered[siblingIndex], reordered[siblingIndex + delta]] = [
      reordered[siblingIndex + delta],
      reordered[siblingIndex],
    ];
    commit(
      (p) =>
        reordered.forEach((r, i) => {
          p.hierarchy.find((a) => a.id === r.id)!.order = i;
        }),
      true,
    );
  };
  const parts = strengthParts(n);
  const contactValue = (labels: string[]) =>
    n.fields.find((f) => labels.includes(f.label.toLowerCase()))?.value || "";
  const patchContact = (label: string, value: string, aliases: string[]) => {
    const existing = n.fields.find((f) =>
      aliases.includes(f.label.toLowerCase()),
    );
    const fields = existing
      ? n.fields.filter((f) => f.id !== existing.id)
      : [...n.fields];
    if (value.trim())
      fields.push({
        id: existing?.id || uid(),
        label,
        value,
        visible: true,
        contact: true,
      });
    patch({ fields });
  };
  return (
    <>
      <Section
        title="Organisationselement"
        action={<span className="tag">{n.kind}</span>}
      >
        <TextField
          label="Nummer"
          type="number"
          min={0}
          step={1}
          value={n.number}
          onCommit={(number) => {
            if (/^\d*$/.test(number)) patch({ number });
          }}
          placeholder="z. B. 1 für EA 1"
        />
        <TextField
          label="Bezeichnung"
          value={n.label}
          onCommit={(label) => patch({ label })}
        />
      </Section>
      <Section title="Taktisches Zeichen">
        <Button icon={Image} className="full" onClick={onSymbols}>
          Zeichen auswählen
        </Button>
        <TextField
          label="Ergänzende taktische Angabe"
          value={n.tacticalText}
          onCommit={(tacticalText) => patch({ tacticalText })}
        />
      </Section>
      <Section title="Elementtyp und Organisation">
        <Select
          label="Elementtyp"
          value={n.kind}
          onChange={(kind) =>
            patch({
              kind: kind as OrganizationNode["kind"],
              label:
                n.label === n.kind || n.label === "Neues Element"
                  ? kind
                  : n.label,
              symbolId: defaultSymbol(kind as OrganizationNode["kind"]),
            })
          }
        >
          {kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Select>
        {(n.kind === "Fahrzeug" || isCommandVehicle(n)) && (
          <Check
            label="Führungsfahrzeug"
            checked={isCommandVehicle(n)}
            onChange={(commandVehicle) => patch({ commandVehicle }, true)}
          />
        )}
        <TextField
          label="Organisation"
          value={n.organization}
          onCommit={(organization) => patch({ organization })}
        />
        <TextField
          label="Kurzbezeichnung / OPTA"
          value={n.shortName || n.callsign}
          onCommit={(shortName) => patch({ shortName, callsign: "" })}
          placeholder="Kennung unter dem Zeichen"
        />
      </Section>
      <Section title="Weitere Informationen">
        <TextField
          label="Ansprechpartner"
          value={contactValue([
            "ansprechpartner",
            "verantwortlich",
            "kontaktperson",
          ])}
          onCommit={(value) =>
            patchContact("Ansprechpartner", value, [
              "ansprechpartner",
              "verantwortlich",
              "kontaktperson",
            ])
          }
        />
        <TextField
          label="Telefonnummer"
          value={contactValue(["telefon", "telefonnummer"])}
          onCommit={(value) =>
            patchContact("Telefon", value, ["telefon", "telefonnummer"])
          }
        />
        <div className="strength-editor">
          <h3>Mannschaftsstärke</h3>
          <div className="strength-fields">
            {(
              [
                ["leaders", "Führer"],
                ["groupLeaders", "Unterführer"],
                ["crew", "Einsatzkräfte"],
              ] as const
            ).map(([key, label]) => (
              <label className="field" key={key}>
                <span>{label}</span>
                <input
                  aria-label={label}
                  type="number"
                  min="0"
                  max="9999"
                  value={parts?.[key] ?? ""}
                  onChange={(e) => {
                    const value = Number(e.target.value || 0);
                    if (!Number.isInteger(value) || value < 0 || value > 9999)
                      return;
                    const strengthParts = {
                      leaders: parts?.leaders || 0,
                      groupLeaders: parts?.groupLeaders || 0,
                      crew: parts?.crew || 0,
                      [key]: value,
                    };
                    patch({ strengthParts, strength: "" });
                  }}
                />
              </label>
            ))}
          </div>
          <div className="strength-result" hidden={!parts && !n.strength}>
            {parts && (
              <div className="strength-summary">
                <label htmlFor={totalStrengthId}>Gesamtstärke</label>
                <span>
                  {parts.leaders}/{parts.groupLeaders}/{parts.crew}/
                  <output id={totalStrengthId}>
                    <u>{parts.leaders + parts.groupLeaders + parts.crew}</u>
                  </output>
                </span>
              </div>
            )}
            {(n.strength || n.strengthParts) && (
              <Button
                onClick={() =>
                  patch({ strength: "", strengthParts: undefined })
                }
              >
                Zurücksetzen
              </Button>
            )}
          </div>
        </div>
      </Section>
      <Section title="Unterstellung und Anordnung">
        <Select
          label="Übergeordnetes Element"
          value={parent?.parentId || ""}
          onChange={(value) =>
            useStore
              .getState()
              .reparent(n.id, value, parent?.placement || "main")
          }
        >
          <option value="">Keine Unterstellung</option>
          {project.nodes
            .filter((a) => !excluded.has(a.id))
            .map((a) => (
              <option value={a.id} key={a.id}>
                {a.label}
              </option>
            ))}
        </Select>
        {parent && (
          <Select
            label="Zuordnung zum übergeordneten Element"
            value={parent.placement}
            onChange={(v) =>
              useStore
                .getState()
                .reparent(n.id, parent.parentId, v as "main" | "left" | "right")
            }
          >
            <option value="main">Unterhalb</option>
            <option value="left">Seitlich links</option>
            <option value="right">Seitlich rechts</option>
          </Select>
        )}
        <Select
          label="Unterelemente anordnen"
          value={n.childrenLayout}
          onChange={(v) =>
            patch({ childrenLayout: v as "horizontal" | "vertical" }, true)
          }
        >
          <option value="horizontal">Horizontal nebeneinander</option>
          <option value="vertical">Vertikal untereinander</option>
        </Select>
        <Check
          label="Position auf Zeichenfläche fixieren"
          checked={project.positions[n.id]?.fixed || false}
          onChange={(fixed) =>
            commit((p) => {
              if (p.positions[n.id]) p.positions[n.id].fixed = fixed;
            })
          }
        />
        <div className="button-row">
          <Button
            icon={Plus}
            onClick={() =>
              useStore.getState().addNode("Einsatzabschnitt", n.id)
            }
          >
            Unterelement
          </Button>
          <Button icon={Copy} onClick={() => useStore.getState().duplicate()}>
            Duplizieren
          </Button>
        </div>
        <Button
          className="full"
          onClick={() =>
            commit((p) => {
              p.positions = autoLayout(p, descendants(p, n.id));
            })
          }
        >
          Teilstruktur automatisch anordnen
        </Button>
        {parent && (
          <>
            <div className="button-row">
              <Button disabled={!canMove(-1)} onClick={() => move(-1)}>
                Reihenfolge früher
              </Button>
              <Button disabled={!canMove(1)} onClick={() => move(1)}>
                Später
              </Button>
            </div>
            <p className="small muted">
              Führungsfahrzeuge und Nummern bestimmen die Anordnung. Bei
              gleichem Vorrang kannst du die Reihenfolge ändern.
            </p>
          </>
        )}
      </Section>
      <Section title="Informationsfeld">
        <Check
          label="Informationsfeld anzeigen"
          checked={n.showInfo}
          onChange={(showInfo) => patch({ showInfo })}
        />
        <Check
          label="Leere Zusatzfelder als Ausfüllzeilen anzeigen"
          checked={n.keepEmptyFields}
          onChange={(keepEmptyFields) => patch({ keepEmptyFields })}
        />
        <Select
          label="Position des Informationsfelds"
          value={n.infoPlacement}
          onChange={(v) => patch({ infoPlacement: v as "right" | "bottom" })}
        >
          <option value="right">Rechts neben dem Zeichen</option>
          <option value="bottom">Unter dem Zeichen</option>
        </Select>
        <p className="small muted">
          Zeigt angelegte, leere Zusatzfelder als Ausfüllzeilen, etwa zum
          handschriftlichen Ergänzen im Ausdruck. Lege dafür unten ein
          Informationsfeld mit leerem Inhalt an.
        </p>
        {(!n.showInfo || !project.view.showInfo) && (
          <p className="small muted">
            Aktiviere zusätzlich die Anzeige der Informationsfelder.
          </p>
        )}
        {n.fields
          .filter(
            (f) =>
              ![
                "ansprechpartner",
                "verantwortlich",
                "kontaktperson",
                "telefon",
                "telefonnummer",
              ].includes(f.label.toLowerCase()),
          )
          .map((field, i) => (
            <div className="contact-editor" key={field.id}>
              <div className="contact-editor-heading">
                <strong>Feld {i + 1}</strong>
                <Button
                  icon={Trash2}
                  aria-label={`Feld ${i + 1} löschen`}
                  onClick={() =>
                    patch({ fields: n.fields.filter((f) => f.id !== field.id) })
                  }
                />
              </div>
              <TextField
                label="Feldbezeichnung"
                value={field.label}
                onCommit={(label) =>
                  patch({
                    fields: n.fields.map((f) =>
                      f.id === field.id ? { ...f, label } : f,
                    ),
                  })
                }
              />
              <TextField
                label="Inhalt"
                value={field.value}
                onCommit={(value) =>
                  patch({
                    fields: n.fields.map((f) =>
                      f.id === field.id ? { ...f, value } : f,
                    ),
                  })
                }
              />
              <Check
                label="Feld anzeigen"
                checked={field.visible}
                onChange={(visible) =>
                  patch({
                    fields: n.fields.map((f) =>
                      f.id === field.id ? { ...f, visible } : f,
                    ),
                  })
                }
              />
              <Check
                label="Als Kontaktdaten behandeln"
                checked={field.contact}
                onChange={(contact) =>
                  patch({
                    fields: n.fields.map((f) =>
                      f.id === field.id ? { ...f, contact } : f,
                    ),
                  })
                }
              />
            </div>
          ))}
        <Button
          icon={Plus}
          className="full"
          onClick={() =>
            patch({
              fields: [
                ...n.fields,
                {
                  id: uid(),
                  label: "Zusatzinformation",
                  value: "",
                  visible: true,
                  contact: true,
                },
              ],
            })
          }
        >
          Informationsfeld ergänzen
        </Button>
      </Section>
      <Section title="Interne Rufgruppen">
        <p className="small muted">
          Kommunikation innerhalb dieses Elements. Verbindungen zur Führung
          bearbeitest du an der Linie.
        </p>
        <TalkEditor
          value={n.internalTalkgroups}
          onChange={(internalTalkgroups) => patch({ internalTalkgroups })}
          onCatalog={onCatalog}
        />
      </Section>
      <Section title="Kommunikationsverbindungen">
        <Button
          icon={Radio}
          className="full"
          onClick={() => useStore.getState().addCommunication(n.id)}
        >
          Verbindung hinzufügen
        </Button>
        {project.communications
          .filter((c) => c.sourceId === n.id || c.targetIds.includes(n.id))
          .map((c) => (
            <button
              key={c.id}
              className="connection-list-item"
              onClick={() => useStore.getState().selectComm(c.id)}
            >
              {c.label || "Kommunikation"}
              <span>
                {c.talkgroups.map((t) => t.name).join(" · ") ||
                  "Noch keine Rufgruppe"}
              </span>
            </button>
          ))}
      </Section>
      <Section title="Bemerkungen">
        <TextField
          label="Bemerkungen"
          multiline
          value={n.notes}
          onCommit={(notes) => patch({ notes })}
        />
      </Section>
      <div className="inspector-section">
        <Button
          icon={Trash2}
          className="danger-text full"
          onClick={() => useStore.getState().deleteSelected()}
        >
          Element und Unterstruktur löschen
        </Button>
      </div>
    </>
  );
}
function CommunicationInspector({
  id,
  onCatalog,
}: {
  id: string;
  onCatalog: () => void;
}) {
  const project = useStore((s) => s.project);
  const c = project.communications.find((c) => c.id === id);
  if (!c) return null;
  const patch = (data: Partial<typeof c>) =>
    useStore.getState().commit((p) =>
      Object.assign(
        p.communications.find((a) => a.id === id)!,
        data,
      ),
    );
  return (
    <>
      <Section title="Kommunikationsverbindung">
        <TextField
          label="Bezeichnung"
          value={c.label}
          onCommit={(label) => patch({ label })}
        />
        <Select
          label="Ausgangspunkt"
          value={c.sourceId}
          onChange={(sourceId) => {
            const targetIds = c.targetIds.filter((id) => id !== sourceId);
            if (!targetIds.length) {
              useStore
                .getState()
                .notify(
                  "Ausgangspunkt und einziges Ziel dürfen nicht identisch sein.",
                );
              return;
            }
            patch({ sourceId, targetIds });
          }}
        >
          {project.nodes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.label}
            </option>
          ))}
        </Select>
        <Check
          label="Zusätzliche Kommunikation (gestrichelt)"
          checked={c.additional}
          onChange={(additional) => patch({ additional })}
        />
        <p className="small muted">
          Diese Beziehung verändert keine organisatorische Unterstellung.
        </p>
      </Section>
      <Section title="Verbindungsweg">
        <p className="small muted">
          Ziehe den blauen Griff in der Skizze, um den Verbindungsweg zu
          verschieben. Die Endpunkte bleiben an den Elementen.
        </p>
        <Button
          disabled={!c.waypoint}
          onClick={() => patch({ waypoint: undefined })}
        >
          Verbindungsweg zurücksetzen
        </Button>
      </Section>
      <Section title="Gemeinsam zugeordnete Ziele">
        <p className="small muted">
          Alle markierten Ziele teilen einen Kommunikationsknoten.
        </p>
        {project.nodes
          .filter((n) => n.id !== c.sourceId)
          .map((n) => (
            <Check
              key={n.id}
              label={n.number ? `${n.number}. ${n.label}` : n.label}
              checked={c.targetIds.includes(n.id)}
              onChange={(checked) => {
                if (!checked && c.targetIds.length === 1) {
                  useStore
                    .getState()
                    .notify("Eine Verbindung braucht mindestens ein Ziel.");
                  return;
                }
                patch({
                  targetIds: checked
                    ? [...c.targetIds, n.id]
                    : c.targetIds.filter((id) => id !== n.id),
                });
              }}
            />
          ))}
      </Section>
      <Section title="Rufgruppen / Kommunikationswege">
        <p className="small muted">
          Bis zu drei Einträge stehen gemeinsam auf einer Verbindung.
        </p>
        <TalkEditor
          value={c.talkgroups}
          onChange={(talkgroups) => patch({ talkgroups })}
          onCatalog={onCatalog}
        />
      </Section>
      <div className="inspector-section">
        <Button
          icon={Trash2}
          className="danger-text full"
          onClick={() => useStore.getState().deleteSelected()}
        >
          Kommunikationsverbindung löschen
        </Button>
      </div>
    </>
  );
}
export function ProjectInspector({ project: p }: { project: Project }) {
  const commit = useStore((s) => s.commit);
  const metadata = (key: keyof Project["metadata"], value: string) =>
    commit((p) => {
      p.metadata[key] = value;
    });
  return (
    <>
      <Section title="Projektinformationen">
        <LogoControl
          value={p.metadata.logo}
          onChange={(logo) => metadata("logo", logo)}
        />
        <TextField
          label="Plantitel"
          value={p.metadata.title}
          onCommit={(v) => metadata("title", v)}
        />
        <TextField
          label="Planungszweck / Einsatzart"
          value={p.metadata.purpose}
          onCommit={(v) => metadata("purpose", v)}
        />
        <TextField
          label="Objekt / Einsatzort"
          value={p.metadata.location}
          onCommit={(v) => metadata("location", v)}
        />
        <TextField
          label="Dienststelle"
          value={p.metadata.service}
          onCommit={(v) => metadata("service", v)}
        />
        <TextField
          label="Bearbeiter"
          value={p.metadata.author}
          onCommit={(v) => metadata("author", v)}
        />
        <div className="field-columns">
          <TextField
            label="Plannummer"
            value={p.metadata.planNumber}
            onCommit={(v) => metadata("planNumber", v)}
          />
          <TextField
            label="Version"
            value={p.metadata.revision}
            onCommit={(v) => metadata("revision", v)}
          />
        </div>
        <TextField
          label="Planungsstand"
          value={p.metadata.status}
          onCommit={(v) => metadata("status", v)}
        />
      </Section>
      <AreaEditor />
      <Section title="Anzeigeoptionen">
        <Check
          label="Kompakte Abstände"
          checked={p.view.compactLayout !== false}
          onChange={(v) =>
            commit((p) => {
              p.view.compactLayout = v;
              p.positions = autoLayout(p);
            })
          }
        />
        {(
          [
            ["showTalkgroups", "Rufgruppen"],
            ["coloredRadioBackgrounds", "Farbige Rufgruppenhintergründe"],
            ["showInfo", "Informationsfelder"],
            ["showContacts", "Kontaktdaten"],
            ["showCallsigns", "Kurzbezeichnung / OPTA anzeigen"],
            ["showStrength", "Mannschaftsstärken"],
            ["showNotes", "Bemerkungen"],
            ["showAdditional", "Zusätzliche Verbindungen"],
            [
              "showCommunicationModes",
              "Betriebsart bei internen Rufgruppen anzeigen",
            ],
            ["grid", "Raster"],
            ["snap", "Am Raster einrasten"],
            ["pageBoundary", "Druckseitenbegrenzung"],
          ] as const
        ).map(([key, label]) => (
          <Check
            key={key}
            label={label}
            checked={p.view[key]}
            onChange={(v) =>
              commit((p) => {
                p.view[key] = v;
              })
            }
          />
        ))}
        <p className="small muted">Ausblenden verändert keine Projektdaten.</p>
      </Section>
    </>
  );
}
export function Inspector({
  onSymbols,
  onCatalog,
  onClose,
}: {
  onSymbols: () => void;
  onCatalog: () => void;
  onClose: () => void;
}) {
  const project = useStore((s) => s.project),
    selected = useStore((s) => s.selected),
    comm = useStore((s) => s.selectedComm);
  const node = project.nodes.find((n) => n.id === selected[0]);
  return (
    <aside className="right-sidebar">
      <header className="panel-heading">
        <div>
          <span className="eyebrow">EIGENSCHAFTEN</span>
          <h2>
            {comm
              ? "Kommunikation"
              : selected.length > 1
                ? `${selected.length} Elemente`
                : node
                  ? "Element bearbeiten"
                  : "Projekt"}
          </h2>
        </div>
        <Button
          icon={PanelRightClose}
          title="Eigenschaften einklappen"
          aria-label="Eigenschaften einklappen"
          onClick={onClose}
        />
      </header>
      <div className="inspector-scroll">
        {selected.length > 1 ? (
          <Section title="Mehrfachauswahl">
            <p>{selected.length} Elemente ausgewählt.</p>
            <Button
              icon={Copy}
              className="full"
              onClick={() => useStore.getState().duplicate()}
            >
              Auswahl duplizieren
            </Button>
            <Button
              icon={LockKeyhole}
              className="full"
              onClick={() =>
                useStore.getState().commit((p) => {
                  for (const id of selected)
                    if (p.positions[id]) p.positions[id].fixed = true;
                })
              }
            >
              Positionen fixieren
            </Button>
            <Button
              icon={Trash2}
              className="danger-text full"
              onClick={() => useStore.getState().deleteSelected()}
            >
              Auswahl löschen
            </Button>
            <AreaEditor selectedIds={selected} />
          </Section>
        ) : comm ? (
          <CommunicationInspector key={comm} id={comm} onCatalog={onCatalog} />
        ) : node ? (
          <NodeInspector
            key={node.id}
            node={node}
            onSymbols={onSymbols}
            onCatalog={onCatalog}
          />
        ) : (
          <ProjectInspector project={project} />
        )}
      </div>
    </aside>
  );
}
