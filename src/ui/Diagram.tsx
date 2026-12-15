import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import {
  ReactFlow,
  useReactFlow,
  Background,
  BackgroundVariant,
  Handle,
  Position,
  ViewportPortal,
  type Node,
  type Edge,
  type NodeProps,
  type EdgeProps,
  type ReactFlowInstance,
  type NodeChangeset,
  SelectionMode,
} from "@xyflow/react";
import "@xyflow/react/style.css";
import {
  Maximize,
  ArrowDown,
  Warehouse,
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  MousePointer2,
  LockKeyhole,
  GitBranch,
  Copy,
  Trash2,
  Radio,
  PanelLeftClose,
} from "lucide-react";
import { useStore } from "../state/store";
import {
  areaGraphic,
  labelGraphic,
  pathD,
  type Scene,
  type SceneRoute,
  type SceneNode,
  type Point,
} from "../render/scene";
import { withWaypoint } from "../render/manual-routing";
import { Button } from "./common";
import { sheetMetrics } from "../render/print";

type DiagramNode = Node<
  { svg: string; width: number; height: number; locked: boolean },
  "organization"
>;
type DiagramEdge = Edge<{ route: SceneRoute; nodes: SceneNode[] }, "bus">;
function OrganizationGraphic({ data, selected }: NodeProps<DiagramNode>) {
  return (
    <div
      className={`organization-graphic ${selected ? "is-selected" : ""}`}
      style={{ width: data.width, height: data.height }}
    >
      <Handle type="target" position={Position.Top} />
      <Handle type="source" position={Position.Bottom} />
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={data.width}
        height={data.height}
        viewBox={`0 0 ${data.width} ${data.height}`}
        role="img"
        aria-label="Organisationselement"
        dangerouslySetInnerHTML={{
          __html: `<g font-family="Arial, Helvetica, sans-serif" fill="#161d25">${data.svg}</g>`,
        }}
      />
      {data.locked && (
        <span className="node-lock" title="Position fixiert">
          <LockKeyhole size={12} />
        </span>
      )}
    </div>
  );
}
function BusEdge({ data, selected }: EdgeProps<DiagramEdge>) {
  const flow = useReactFlow();
  const [preview, setPreview] = useState<Point>();
  const dragging = useRef(false),
    moved = useRef(false);
  if (!data) return null;
  const r = preview
    ? withWaypoint(data.route, preview, data.nodes)
    : data.route;
  const gripOffset = {
    x: r.label ? r.label.width / 2 - 10 : 0,
    y: r.label ? -r.label.height / 2 : 0,
  };
  const pointer = (e: { clientX: number; clientY: number }) => {
    const p = flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    const label = data.route.label;
    return {
      x: p.x - (label ? label.width / 2 - 10 : 0),
      y: p.y + (label ? label.height / 2 : 0),
    };
  };
  const commit = (point: Point) =>
    useStore.getState().commit((p) => {
      const c = p.communications.find((c) => c.id === r.id);
      if (c) c.waypoint = withWaypoint(data.route, point, data.nodes).handle;
    });
  return (
    <g className={`bus-edge ${selected ? "selected" : ""}`}>
      {r.paths.map((points, i) => (
        <g key={i}>
          <path
            d={pathD(points)}
            fill="none"
            stroke="transparent"
            strokeWidth={18}
            className="react-flow__edge-interaction"
          />
          <path
            d={pathD(points)}
            fill="none"
            stroke={selected ? "#2868ba" : "#344050"}
            strokeWidth={selected ? 2.8 : 1.5}
            strokeDasharray={r.additional ? "7 5" : undefined}
          />
        </g>
      ))}
      {r.label && (
        <g
          dangerouslySetInnerHTML={{ __html: labelGraphic(r.label) }}
          className="communication-label"
        />
      )}
      {selected && r.communication && r.handle && (
        <circle
          data-route-handle={r.id}
          className="nodrag nopan route-handle"
          role="button"
          aria-label="Verbindungsweg verschieben"
          tabIndex={0}
          cx={r.handle.x + gripOffset.x}
          cy={r.handle.y + gripOffset.y}
          r={7}
          fill="#2868ba"
          stroke="white"
          strokeWidth={2}
          style={{ cursor: "move", pointerEvents: "all" }}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            moved.current = false;
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return;
            e.stopPropagation();
            moved.current = true;
            setPreview(pointer(e));
          }}
          onPointerUp={(e) => {
            if (!dragging.current) return;
            e.stopPropagation();
            dragging.current = false;
            if (moved.current) commit(pointer(e));
            setPreview(undefined);
          }}
          onPointerCancel={() => {
            dragging.current = false;
            setPreview(undefined);
          }}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            const d = (
              {
                ArrowLeft: [-10, 0],
                ArrowRight: [10, 0],
                ArrowUp: [0, -10],
                ArrowDown: [0, 10],
              } as Record<string, number[]>
            )[e.key];
            if (d) {
              e.preventDefault();
              e.stopPropagation();
              commit({ x: r.handle!.x + d[0], y: r.handle!.y + d[1] });
            }
          }}
        >
          <title>Verbindungsweg ziehen oder mit Pfeiltasten verschieben</title>
        </circle>
      )}
    </g>
  );
}
const nodeTypes = { organization: OrganizationGraphic },
  edgeTypes = { bus: BusEdge };
export function Diagram({
  scene,
  toggleLeft,
}: {
  scene: Scene;
  toggleLeft: () => void;
}) {
  const project = useStore((s) => s.project),
    selected = useStore((s) => s.selected),
    selectedComm = useStore((s) => s.selectedComm),
    layoutVersion = useStore((s) => s.layoutVersion);
  const [flow, setFlow] =
    useState<ReactFlowInstance<DiagramNode, DiagramEdge>>();
  const [zoom, setZoom] = useState(1);
  const [context, setContext] = useState<{
    x: number;
    y: number;
    id: string;
  }>();
  const mapped = useMemo<DiagramNode[]>(
    () =>
      scene.nodes.map((n) => ({
        id: n.id,
        type: "organization",
        position: { x: n.x, y: n.y },
        data: {
          svg: n.svg,
          width: n.width,
          height: n.height,
          locked: project.positions[n.id]?.fixed || false,
        },
        width: n.width,
        height: n.height,
        draggable: !project.positions[n.id]?.fixed,
        selected: selected.includes(n.id),
      })),
    [scene.nodes, project.positions, selected],
  );
  const [nodes, setNodes] = useState(mapped);
  useEffect(() => setNodes(mapped), [mapped]);
  const edges = useMemo<DiagramEdge[]>(
    () =>
      scene.routes.map((r) => ({
        id: r.id,
        source: r.source,
        target: r.targets[0],
        type: "bus",
        selected: selectedComm === r.id,
        data: { route: r, nodes: scene.nodes },
      })),
    [scene.routes, selectedComm],
  );
  useEffect(() => {
    if (flow) {
      const timer = setTimeout(() => {
        void flow.fitBounds(scene.bounds, { padding: 40, duration: 300 });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [flow, layoutVersion]);
  const changes = useCallback(
    (updates: NodeChangeset<DiagramNode>) =>
      setNodes((ns) => updates.applyTo(ns)),
    [],
  );
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (
        (e.target as HTMLElement)?.closest(
          'input,textarea,select,[contenteditable="true"]',
        ) ||
        document.querySelector('[role="dialog"]')
      )
        return;
      if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        void flow?.fitBounds(scene.bounds, { padding: 40, duration: 300 });
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [flow, scene.bounds]);
  const sheet = sheetMetrics(project, scene);
  const pageX =
    scene.bounds.x +
    scene.bounds.width / 2 -
    sheet.area.width / sheet.scale / 2 -
    sheet.area.x / sheet.scale;
  const pageY =
    scene.bounds.y +
    scene.bounds.height / 2 -
    sheet.area.height / sheet.scale / 2 -
    sheet.area.y / sheet.scale;
  const act = (f: () => void) => {
    f();
    setContext(undefined);
  };
  return (
    <div
      className="diagram-container"
      onMouseDown={() => context && setContext(undefined)}
    >
      <div className="canvas-tools">
        <Button
          icon={PanelLeftClose}
          title="Linke Seitenleiste ein-/ausblenden"
          aria-label="Linke Seitenleiste ein-/ausblenden"
          onClick={toggleLeft}
        />
        <span className="canvas-title">
          {project.view.mode === "radio"
            ? "Fernmeldeskizzen"
            : "Einsatzorganigramm"}
        </span>
        <span className="canvas-tools-spacer" />
        <span className="zoom-label">{Math.round(zoom * 100)} %</span>
        <Button
          icon={Minus}
          aria-label="Verkleinern"
          title="Verkleinern"
          onClick={() => void flow?.zoomOut({ duration: 150 })}
        />
        <Button
          icon={Plus}
          aria-label="Vergrößern"
          title="Vergrößern"
          onClick={() => void flow?.zoomIn({ duration: 150 })}
        />
        <Button
          icon={Maximize}
          aria-label="Gesamtansicht"
          title="Gesamtansicht (F)"
          onClick={() =>
            void flow?.fitBounds(scene.bounds, { padding: 40, duration: 300 })
          }
        />
      </div>
      <ReactFlow<DiagramNode, DiagramEdge>
        nodes={nodes}
        edges={edges}
        forceColorMode="light"
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={changes}
        onInit={setFlow}
        minZoom={0.1}
        maxZoom={2.5}
        fitView
        fitViewOptions={{ padding: 40, maxZoom: 0.85 }}
        selectionOnDrag
        selectionMode={SelectionMode.Partial}
        panOnDrag={[1, 2]}
        nodesConnectable={false}
        deleteKeyCode={null}
        multiSelectionKeyCode={["Meta", "Control", "Shift"]}
        onMove={(_, v) => setZoom(v.zoom)}
        snapToGrid={project.view.snap}
        snapGrid={[20, 20]}
        onNodeClick={(e, n) => {
          const s = useStore.getState();
          s.select(
            e.metaKey || e.ctrlKey || e.shiftKey
              ? s.selected.includes(n.id)
                ? s.selected.filter((id) => id !== n.id)
                : [...s.selected, n.id]
              : [n.id],
          );
        }}
        onSelectionEnd={() => {
          const ids = nodes.filter((n) => n.selected).map((n) => n.id);
          if (ids.length) useStore.getState().select(ids);
        }}
        onNodeDragStop={(_, n, dragged) => {
          const changes = dragged?.length ? dragged : [n];
          useStore.getState().commit((p) => {
            for (const a of changes)
              p.positions[a.id] = {
                ...a.position,
                fixed: p.positions[a.id]?.fixed || false,
                manual: true,
              };
          });
        }}
        onEdgeClick={(_, edge) => {
          const s = useStore.getState();
          if (edge.data?.route.communication) s.selectComm(edge.id);
          else {
            s.select([]);
            s.notify(
              "Doppelklick auf die Linie legt eine Kommunikationsverbindung an.",
            );
          }
        }}
        onEdgeDoubleClick={(_, e) => {
          if (!e.data?.route.communication)
            useStore.getState().addCommunication(e.source, e.target);
        }}
        onPaneClick={() => useStore.getState().select([])}
        onNodeContextMenu={(e, n) => {
          e.preventDefault();
          useStore.getState().select([n.id]);
          setContext({
            x: Math.min(e.clientX, window.innerWidth - 250),
            y: Math.min(e.clientY, window.innerHeight - 360),
            id: n.id,
          });
        }}
      >
        <ViewportPortal>
          <svg
            className="area-frames"
            width="1"
            height="1"
            style={{
              position: "absolute",
              overflow: "visible",
              pointerEvents: "none",
              zIndex: -1,
            }}
            fontFamily="Arial, Helvetica, sans-serif"
            dangerouslySetInnerHTML={{
              __html: scene.areas.map(areaGraphic).join(""),
            }}
          />
        </ViewportPortal>
        {project.view.grid && (
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1}
            color="#c7d0dc"
          />
        )}
        {project.view.pageBoundary && (
          <ViewportPortal>
            <div
              className="actual-page-boundary"
              style={{
                position: "absolute",
                pointerEvents: "none",
                left: pageX,
                top: pageY,
                width: sheet.width / sheet.scale,
                height: sheet.height / sheet.scale,
                border: "2px dashed #829bb6",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: -25,
                  left: 0,
                  color: "#607a96",
                  fontSize: 17,
                }}
              >
                {project.print.paper} · Druckseite
              </span>
            </div>
          </ViewportPortal>
        )}
      </ReactFlow>
      {!scene.nodes.length && (
        <div className="empty-canvas">
          <GitBranch size={36} />
          <h2>Eine klare Struktur beginnt hier.</h2>
          <p>
            Lege die Einsatzleitung an und ergänze ihre unterstellten Einheiten.
          </p>
          <Button
            className="primary"
            icon={Plus}
            onClick={() => useStore.getState().addNode("Einsatzleitung")}
          >
            Einsatzleitung hinzufügen
          </Button>
          <Button onClick={() => useStore.getState().newProject(true)}>
            Musterplanung öffnen
          </Button>
        </div>
      )}
      <div className="canvas-hint">
        <MousePointer2 size={13} />
        <span>
          Ziehen: Auswahl · Mausrad: Zoom · rechte Maustaste: Verschieben
        </span>
      </div>
      {context && (
        <div
          className="context-menu"
          style={{ left: context.x, top: context.y }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {project.nodes
            .find((n) => n.id === context.id)
            ?.kind.includes("Einsatzleitung") && (
            <>
              <Button
                icon={Radio}
                onClick={() =>
                  act(() => useStore.getState().addDispatch(context.id))
                }
              >
                Leitstelle hinzufügen
              </Button>
              <Button
                icon={Warehouse}
                onClick={() =>
                  act(() =>
                    useStore
                      .getState()
                      .addNode("Bereitstellungsraum", context.id, "right"),
                  )
                }
              >
                Bereitstellungsraum hinzufügen
              </Button>
            </>
          )}
          <Button
            icon={ArrowDown}
            onClick={() =>
              act(() => useStore.getState().addNode("Sonstiges", context.id))
            }
          >
            Unterelement nach unten hinzufügen
          </Button>
          <Button
            icon={GitBranch}
            onClick={() =>
              act(() => {
                const p = useStore.getState().project;
                const parent = p.hierarchy.find(
                  (r) => r.childId === context.id,
                );
                useStore
                  .getState()
                  .addNode("Sonstiges", parent?.parentId || "");
              })
            }
          >
            Gleichgeordnetes Element
          </Button>
          <Button
            icon={ArrowLeft}
            onClick={() =>
              act(() =>
                useStore.getState().addNode("Sonstiges", context.id, "left"),
              )
            }
          >
            Seitliches Element links
          </Button>
          <Button
            icon={ArrowRight}
            onClick={() =>
              act(() =>
                useStore.getState().addNode("Sonstiges", context.id, "right"),
              )
            }
          >
            Seitliches Element rechts
          </Button>
          <Button
            icon={Radio}
            onClick={() =>
              act(() => useStore.getState().addCommunication(context.id))
            }
          >
            Kommunikation hinzufügen
          </Button>
          <Button
            icon={Copy}
            onClick={() => act(() => useStore.getState().duplicate())}
          >
            Teilstruktur duplizieren
          </Button>
          <Button
            icon={Trash2}
            className="danger-text"
            onClick={() => act(() => useStore.getState().deleteSelected())}
          >
            Element löschen
          </Button>
        </div>
      )}
    </div>
  );
}
