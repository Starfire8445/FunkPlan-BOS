import { useState } from "react";
import { uid } from "../domain/model";
import { useStore } from "../state/store";
import { Button, Check, Modal, Select } from "./common";
export function CommunicationDialog() {
  const p = useStore((s) => s.project),
    initial = useStore((s) => s.communicationDraftSource);
  const [source, setSource] = useState(initial || p.nodes[0]?.id || ""),
    [targets, setTargets] = useState<string[]>([]);
  const close = () => useStore.setState({ communicationDraftSource: null });
  const existing = p.communications.find(
    (c) =>
      c.sourceId === source && targets.some((id) => c.targetIds.includes(id)),
  );
  return (
    <Modal title="Kommunikation frei verbinden" onClose={close}>
      <div className="modal-body">
        <p>
          Wähle Ausgangspunkt und ein oder mehrere Ziele. Die organisatorische
          Unterstellung bleibt dabei erhalten. Mehrere Ziele teilen eine
          gemeinsame Rufgruppe.
        </p>
        <Select
          label="Ausgangspunkt der neuen Verbindung"
          value={source}
          onChange={(id) => {
            setSource(id);
            setTargets((t) => t.filter((x) => x !== id));
          }}
        >
          {p.nodes.map((n) => (
            <option value={n.id} key={n.id}>
              {n.number ? n.number + ". " : ""}
              {n.label}
            </option>
          ))}
        </Select>
        <h3>Ziele der Verbindung</h3>
        <div className="connection-targets">
          {p.nodes
            .filter((n) => n.id !== source)
            .map((n) => (
              <Check
                key={n.id}
                label={n.number ? `${n.number}. ${n.label}` : n.label}
                checked={targets.includes(n.id)}
                onChange={(checked) =>
                  setTargets((old) =>
                    checked ? [...old, n.id] : old.filter((id) => id !== n.id),
                  )
                }
              />
            ))}
        </div>
        {existing && (
          <div className="notice">
            <span>
              Zu einem gewählten Ziel gibt es bereits eine Verbindung. Ihre
              Rufgruppen kannst du direkt bearbeiten.
            </span>
            <Button
              onClick={() => {
                useStore.getState().selectComm(existing.id);
                close();
              }}
            >
              Vorhandene Verbindung bearbeiten
            </Button>
          </div>
        )}
        <Button
          className="primary full"
          disabled={!source || !targets.length || !!existing}
          onClick={() => {
            const id = uid();
            useStore.getState().commit((p) =>
              p.communications.push({
                id,
                sourceId: source,
                targetIds: targets,
                talkgroups: [],
                label: "Kommunikation",
                additional: targets.some(
                  (target) =>
                    !p.hierarchy.some(
                      (r) => r.parentId === source && r.childId === target,
                    ),
                ),
              }),
            );
            useStore.getState().selectComm(id);
            close();
          }}
        >
          Verbindung anlegen
        </Button>
      </div>
    </Modal>
  );
}
