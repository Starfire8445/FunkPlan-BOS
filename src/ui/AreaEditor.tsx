import { uid } from "../domain/model";
import { useStore } from "../state/store";
import { Button, Check, Section, Select, TextField } from "./common";
export function AreaEditor({ selectedIds = [] }: { selectedIds?: string[] }) {
  const project = useStore((s) => s.project),
    commit = useStore((s) => s.commit);
  const add = () => {
    commit((p) =>
      p.areas.push({
        id: uid(),
        name: "Neue Gruppe",
        color: "#3974a8",
        nodeIds: selectedIds.length
          ? [...selectedIds]
          : p.nodes.slice(0, 1).map((n) => n.id),
      }),
    );
    useStore.getState().select([]);
    requestAnimationFrame(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>(
        '.area-editor input[aria-label="Gruppenname"]',
      );
      const input = inputs[inputs.length - 1];
      input?.focus();
      input?.select();
    });
  };
  if (selectedIds.length)
    return (
      <Button className="full" onClick={add}>
        Auswahl gruppieren
      </Button>
    );
  return (
    <Section title="Gruppenrahmen">
      <p className="small muted">
        Mehrere Elemente markieren und „Auswahl gruppieren“ wählen. Rahmen und
        Name erscheinen auch im Ausdruck.
      </p>
      <Button className="full" disabled={!project.nodes.length} onClick={add}>
        Gruppenrahmen hinzufügen
      </Button>
      {project.areas.map((area) => (
        <details key={area.id} className="area-editor" open>
          <summary>{area.name || "Gruppe"}</summary>
          <TextField
            label="Gruppenname"
            value={area.name}
            onCommit={(name) =>
              commit((p) => {
                p.areas.find((a) => a.id === area.id)!.name = name;
              })
            }
          />
          <Select
            label="Gruppenfarbe"
            value={area.color}
            onChange={(color) =>
              commit((p) => {
                p.areas.find((a) => a.id === area.id)!.color = color;
              })
            }
          >
            {[
              ["#3974a8", "Blau"],
              ["#60834b", "Grün"],
              ["#a77b32", "Ocker"],
              ["#8069a5", "Violett"],
              ["#76818d", "Grau"],
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
            {!["#3974a8", "#60834b", "#a77b32", "#8069a5", "#76818d"].includes(
              area.color,
            ) && <option value={area.color}>Eigene Farbe</option>}
          </Select>
          <details>
            <summary>Elemente der Gruppe</summary>
            {project.nodes.map((n) => (
              <Check
                key={n.id}
                label={n.number ? `${n.number}. ${n.label}` : n.label}
                checked={area.nodeIds.includes(n.id)}
                onChange={(checked) =>
                  commit((p) => {
                    const a = p.areas.find((a) => a.id === area.id)!;
                    a.nodeIds = checked
                      ? [...a.nodeIds, n.id]
                      : a.nodeIds.filter((id) => id !== n.id);
                  })
                }
              />
            ))}
          </details>
          <Button
            onClick={() =>
              commit((p) => {
                p.areas = p.areas.filter((a) => a.id !== area.id);
              })
            }
          >
            Gruppenrahmen entfernen
          </Button>
        </details>
      ))}
    </Section>
  );
}
