/**
 * group.tsx
 * Platzierung: src/components/nodes/group.tsx
 */

import {
  Fragment,
  memo,
  useState,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import {
  NodeResizer,
  Handle,
  Position,
  Node,
  Edge,
  useReactFlow,
  useUpdateNodeInternals,
  useStore as useFlowStore,
  internalsSymbol,
  ReactFlowState,
} from "reactflow";
import { appendHistory, useStore } from "@/config/store";
import { BlockTitle } from "./experienceLabel";
import {
  collapseGroverSubprocess,
  subprocessHasOnlyGroverBlocks,
} from "@/lib/expandGrover";
import { circuitLevelChanged, restoreCompactModel } from "@/lib/circuitLevel";
import { pauseHistory } from "@/lib/pauseHistory";
import {
  collapseStatePreparationGroup,
  compactFormName,
  statePreparationGroupChanged,
} from "@/lib/statePreparationGroups";
import { shallow } from "zustand/shallow";
import { awareness } from "@/yjs";

const selector = (state: {
  nodes: Node[];
  updateNodeValue: (nodeId: string, field: string, nodeVal: any) => void;
}) => ({
  nodes: state.nodes,
  updateNodeValue: state.updateNodeValue,
});

const EXPANDED_MIN_WIDTH = 300;
const EXPANDED_MIN_HEIGHT = 200;
const COLLAPSED_HEIGHT = 48;

const QUANTUM_TYPES = new Set([
  "gateNode",
  "quantumOperatorNode",
  "ancillaNode",
  "statePreparationNode",
  "uncomputeNode",
  "algorithmNode",
  "qubitNode",
  "measurementNode",
]);
const CLASSICAL_TYPES = new Set([
  "dataTypeNode",
  "classicalAlgorithmNode",
  "classicalOperatorNode",
]);

type GroupType = "quantum" | "classical" | "mixed";

function isDescendantOf(node: Node, groupId: string, nodes: Node[]): boolean {
  let parent = node.parentNode;
  while (parent) {
    if (parent === groupId) return true;
    parent = nodes.find((n) => n.id === parent)?.parentNode;
  }
  return false;
}

function getGroupType(childNodes: Node[]): GroupType {
  const types = childNodes.map((n) => n.type ?? "");
  const hasQuantum = types.some((t) => QUANTUM_TYPES.has(t));
  const hasClassical = types.some((t) => CLASSICAL_TYPES.has(t));
  if (hasQuantum && hasClassical) return "mixed";
  if (hasClassical) return "classical";
  return "quantum";
}

function getGroupStyle(type: GroupType) {
  switch (type) {
    case "quantum":
      return { color: "#3b82f6", borderRadius: "8px", borderStyle: "dashed" };
    case "classical":
      return { color: "#f97316", borderRadius: "20px", borderStyle: "dashed" };
    case "mixed":
      return { color: "#8b5cf6", borderRadius: "4px", borderStyle: "dashed" };
  }
}

// Determine the handle color from the handle ID
function getHandleColor(handleId: string): string {
  if (handleId.toLowerCase().includes("quantum")) return "#93c5fd";
  if (handleId.toLowerCase().includes("classical")) return "#F5A843";
  if (handleId.toLowerCase().includes("ancilla")) return "#c084fc";
  return "#94a3b8";
}

interface ProxyHandle {
  id: string;
  type: "source" | "target";
  color: string;
  index: number;
  total: number;
  /** short name: the node the port belongs to and, if it has several, which port */
  label: string;
  /** explanation shown on hover */
  description: string;
  /** the inner port is already connected directly, so the group port is not free */
  taken: boolean;
}

/** The node a handle belongs to: handle ids end with the id of their node. */
function findHandleOwner(handleId: string, nodes: Node[]): Node | undefined {
  return nodes
    .filter((n) => n.type !== "groupNode" && handleId.endsWith(n.id))
    .toSorted((a, b) => b.id.length - a.id.length)[0];
}

/** Names a port after the node it reflects, e.g. "Measurement · result". */
function describePort(
  handleId: string,
  type: "source" | "target",
  nodes: Node[],
): { label: string; description: string } {
  const owner = findHandleOwner(handleId, nodes);
  const kind = handleId.toLowerCase().includes("classical")
    ? "classical"
    : handleId.toLowerCase().includes("ancilla")
      ? "ancilla"
      : "quantum";
  const direction = type === "source" ? "output" : "input";
  if (!owner) {
    return {
      label: `${kind} ${direction}`,
      description: `${kind[0].toUpperCase()}${kind.slice(1)} ${direction} of this group.`,
    };
  }
  const nodeLabel: string = owner.data?.label || owner.type || "Node";
  const index = Number(
    handleId.slice(0, -owner.id.length).match(/(\d+)$/)?.[1] ?? 0,
  );

  let role: string | undefined;
  if (owner.type === "measurementNode" && type === "source")
    role = index === 0 ? "result" : "qubits";
  else if (owner.data?.label === "CNOT") role = ["control", "target"][index];
  else if (owner.data?.label === "Toffoli")
    role = ["control 1", "control 2", "target"][index];
  else if (type === "source" && owner.data?.outputs?.[index]?.identifier)
    role = owner.data.outputs[index].identifier;

  const label = role ? `${nodeLabel} · ${role}` : nodeLabel;
  const description =
    `${kind[0].toUpperCase()}${kind.slice(1)} ${direction} of “${nodeLabel}”` +
    `${role ? ` (${role})` : ""} inside this group. ` +
    `It is the same port as on that node, so only one of the two can be connected.`;
  return { label, description };
}
/** A handle of a child node as React Flow measured it on the canvas. */
interface ChildHandle {
  nodeId: string;
  id: string;
  type: "source" | "target";
  /** center of the handle, relative to the group */
  x: number;
  y: number;
}

/**
 * Reads the handles of a group's direct children from React Flow's measured handle
 * bounds, so the proxy handles use the real handle ids of every node type (also the
 * ones built by OutputPort, e.g. "classicalHandlemeasurementNodeOutput0<id>"). The
 * bounds are kept while a node is hidden, so this also works for a collapsed group.
 * Encoded as strings so that the store selector can compare them shallowly.
 */
const childHandlesSelector =
  (groupId: string) =>
  (s: ReactFlowState): string[] => {
    const result: string[] = [];
    s.nodeInternals.forEach((n) => {
      if (n.parentNode !== groupId) return;
      const bounds = (n as any)[internalsSymbol]?.handleBounds;
      for (const type of ["source", "target"] as const) {
        for (const h of bounds?.[type] ?? []) {
          if (!h.id) continue;
          // the fallback handles of a nested group are not real ports
          if (h.id.startsWith("groupInput") || h.id.startsWith("groupOutput"))
            continue;
          result.push(
            `${type}\u0000${Math.round(n.position.y + h.y + (h.height ?? 0) / 2)}\u0000${n.id}\u0000${h.id}\u0000${Math.round(n.position.x + h.x + (h.width ?? 0) / 2)}`,
          );
        }
      }
    });
    return result;
  };

const parseChildHandles = (encoded: string[]): ChildHandle[] =>
  encoded.map((s) => {
    const [type, y, nodeId, id, x] = s.split("\u0000");
    return {
      type: type as "source" | "target",
      x: Number(x),
      y: Number(y),
      nodeId,
      id,
    };
  });

/** Identifies a handle of a node: handle ids alone may repeat across nodes. */
const handleKey = (nodeId: string, handleId?: string | null) =>
  `${nodeId}\u0000${handleId}`;

/** The ports of a group as a bullet list, for its explanation. */
const portList = (handles: ProxyHandle[]) =>
  handles.length
    ? handles
        .map((h) => `• ${h.label}${h.taken ? " (connected inside)" : ""}`)
        .join("\n")
    : "• none";

/**
 * Computes the proxy handles of a group: every handle of a child node that is not
 * connected to another child of the same group. A group port and the inner port it
 * reflects are one port, so a port whose inner handle is connected directly to a node
 * outside the group is shown as taken.
 */
function getProxyHandles(
  childHandles: ChildHandle[],
  edges: Edge[],
  nodes: Node[],
): { inputs: ProxyHandle[]; outputs: ProxyHandle[]; hasInputs: boolean } {
  const childIds = new Set(childHandles.map((h) => h.nodeId));
  const internalEdges = edges.filter(
    (e) => childIds.has(e.source) && childIds.has(e.target),
  );
  const internalSources = new Set(
    internalEdges.map((e) => handleKey(e.source, e.sourceHandle)),
  );
  const internalTargets = new Set(
    internalEdges.map((e) => handleKey(e.target, e.targetHandle)),
  );
  const directSources = new Set(
    edges
      .filter((e) => childIds.has(e.source))
      .map((e) => handleKey(e.source, e.sourceHandle)),
  );
  const directTargets = new Set(
    edges
      .filter((e) => childIds.has(e.target))
      .map((e) => handleKey(e.target, e.targetHandle)),
  );

  const free = (
    type: "source" | "target",
    internal: Set<string>,
    direct: Set<string>,
  ) =>
    childHandles
      .filter((h) => h.type === type && !internal.has(handleKey(h.nodeId, h.id)))
      .toSorted((a, b) => a.y - b.y)
      .map(
        (h, index, all): ProxyHandle => ({
          id: h.id,
          type,
          color: getHandleColor(h.id),
          index,
          total: all.length,
          ...describePort(h.id, type, nodes),
          taken: direct.has(handleKey(h.nodeId, h.id)),
        }),
      );

  const inputs = free("target", internalTargets, directTargets);
  const outputs = free("source", internalSources, directSources);
  return { inputs, outputs, hasInputs: inputs.length > 0 };
}

/** A port of a template group as stored in its data (see templateInsert.ts). */
type TemplatePortData =
  | string
  | { id: string; label?: string; description?: string };

/**
 * The fixed ports of a template group. A port is taken when its inner handle is
 * already connected directly, i.e. by an edge that does not start or end at the group.
 */
function templateProxyHandles(
  ports: TemplatePortData[],
  type: "source" | "target",
  groupId: string,
  edges: Edge[],
  nodes: Node[],
): ProxyHandle[] {
  return ports.map((port, index) => {
    const p = typeof port === "string" ? { id: port } : port;
    const generic = describePort(p.id, type, nodes);
    return {
      id: p.id,
      type,
      color: getHandleColor(p.id),
      index,
      total: ports.length,
      label: p.label ?? generic.label,
      description: p.description
        ? `${p.description} Same port as on the node inside the group, so only one of the two can be connected.`
        : generic.description,
      taken: edges.some((e) =>
        type === "source"
          ? e.source !== groupId && e.sourceHandle === p.id
          : e.target !== groupId && e.targetHandle === p.id,
      ),
    };
  });
}

export const GroupNode = memo((node: Node) => {
  const { data, selected, id } = node;
  const { nodes, updateNodeValue } = useStore(selector, shallow);
  const { setNodes, getNodes, getEdges, setEdges } = useReactFlow();

  const [isEditingLabel, setIsEditingLabel] = useState(false);
  // the group port whose link to the inner port is shown (hover on either of them)
  const [hoveredPort, setHoveredPort] = useState<string | null>(null);
  const [editableLabel, setEditableLabel] = useState(data.label || "Group");
  const collapsed = data.collapsed === true;
  const locked = data.locked === true;

  const childNodes = nodes.filter((n) => n.parentNode === id);
  // a group made from a template (see templateInsert.ts) has fixed ports and type
  const templatePorts = data.templatePorts as
    | {
        inputs: TemplatePortData[];
        outputs: TemplatePortData[];
        groupType?: GroupType;
      }
    | undefined;
  const groupType = templatePorts?.groupType ?? getGroupType(childNodes);
  const groupStyle = getGroupStyle(groupType);
  const color = groupStyle.color;
  const borderRadius = groupStyle.borderRadius;
  const borderStyle = collapsed ? "solid" : groupStyle.borderStyle;

  const encodedChildHandles = useFlowStore(
    useMemo(() => childHandlesSelector(id), [id]),
    shallow,
  );
  const edges = useFlowStore((s) => s.edges);
  const childHandles = useMemo(
    () => parseChildHandles(encodedChildHandles),
    [encodedChildHandles],
  );

  // template groups have fixed ports; other groups offer every handle of their
  // children that is not connected inside the group. Both stay while collapsed, so
  // edges attached to them keep their handle.
  const {
    inputs: proxyInputs,
    outputs: proxyOutputs,
    hasInputs: groupHasInputs,
  } = useMemo(
    () =>
      templatePorts
        ? {
            inputs: templateProxyHandles(
              templatePorts.inputs,
              "target",
              id,
              edges,
              nodes,
            ),
            outputs: templateProxyHandles(
              templatePorts.outputs,
              "source",
              id,
              edges,
              nodes,
            ),
            hasInputs: templatePorts.inputs.length > 0,
          }
        : getProxyHandles(childHandles, edges, nodes),
    [templatePorts, childHandles, edges, nodes, id],
  );

  // Hovering a port of an inner node highlights the group port it is reflected by
  // (the inner nodes are not rendered inside the group, so this listens on the page).
  const proxyIds = useMemo(
    () => new Set([...proxyInputs, ...proxyOutputs].map((h) => h.id)),
    [proxyInputs, proxyOutputs],
  );
  useEffect(() => {
    if (collapsed || proxyIds.size === 0) return;
    const childIds = new Set(childHandles.map((h) => h.nodeId));
    const onOver = (event: MouseEvent) => {
      const handle = (event.target as Element | null)?.closest?.(
        ".react-flow__handle",
      ) as HTMLElement | null;
      const handleId = handle?.dataset.handleid;
      const nodeId = handle?.dataset.nodeid;
      if (handleId && nodeId && childIds.has(nodeId) && proxyIds.has(handleId))
        setHoveredPort(handleId);
    };
    const onOut = (event: MouseEvent) => {
      const handle = (event.target as Element | null)?.closest?.(
        ".react-flow__handle",
      ) as HTMLElement | null;
      if (handle && childIds.has(handle.dataset.nodeid ?? ""))
        setHoveredPort(null);
    };
    document.addEventListener("mouseover", onOver);
    document.addEventListener("mouseout", onOut);
    return () => {
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseout", onOut);
    };
  }, [collapsed, proxyIds, childHandles]);

  // the link drawn from the hovered group port to the inner port it reflects
  const hoveredLink = useMemo(() => {
    if (!hoveredPort || collapsed) return null;
    const port = [...proxyInputs, ...proxyOutputs].find(
      (h) => h.id === hoveredPort,
    );
    const inner = childHandles.find((h) => h.id === hoveredPort);
    if (!port || !inner) return null;
    return { port, inner };
  }, [hoveredPort, collapsed, proxyInputs, proxyOutputs, childHandles]);
  // React Flow measures handles only when a node is resized, so the group is
  // re-measured whenever its ports change; otherwise edges cannot attach to new ports
  const updateNodeInternals = useUpdateNodeInternals();
  const portKey = [...proxyInputs, ...proxyOutputs].map((h) => h.id).join("|");
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, portKey, collapsed, updateNodeInternals]);

  // explanation of the group: what it does (templates) and which ports it offers
  const groupExplanation = [
    data.description,
    `Inputs:\n${portList(proxyInputs)}`,
    `Outputs:\n${portList(proxyOutputs)}`,
    "Each port of the group is the port of the node inside it that it is named after. Connect either the group port or the port on the inner node, not both.",
  ]
    .filter(Boolean)
    .join("\n\n");

  // a collapsed group stays tall enough to keep its ports apart
  const collapsedHeight = Math.max(
    COLLAPSED_HEIGHT,
    28 * Math.max(proxyInputs.length, proxyOutputs.length) + 20,
  );

  const getChildBounds = useCallback(() => {
    const allNodes = getNodes();
    const children = allNodes.filter((n) => n.parentNode === id);
    if (children.length === 0) return null;

    // for subgroups use style.width/height, which is the real size rather than the collapsed one
    const getNodeWidth = (n: Node) =>
      n.type === "groupNode"
        ? ((n.style?.width as number) ?? n.width ?? 100)
        : (n.width ?? 100);
    const getNodeHeight = (n: Node) =>
      n.type === "groupNode"
        ? ((n.style?.height as number) ?? n.height ?? 100)
        : (n.height ?? 100);

    const minX = Math.min(...children.map((n) => n.position.x)) - 20;
    const minY = Math.min(...children.map((n) => n.position.y)) - 40;
    const maxX =
      Math.max(...children.map((n) => n.position.x + getNodeWidth(n))) + 20;
    const maxY =
      Math.max(...children.map((n) => n.position.y + getNodeHeight(n))) + 20;

    return {
      width: Math.max(maxX - minX, EXPANDED_MIN_WIDTH),
      height: Math.max(maxY - minY, EXPANDED_MIN_HEIGHT),
    };
  }, [id, getNodes]);

  const toggleCollapse = useCallback(() => {
    const newCollapsed = !collapsed;
    setNodes((nds: Node[]) => {
      // Alle Nachfahren-IDs rekursiv sammeln
      const getDescendants = (groupId: string): Set<string> => {
        const result = new Set<string>();
        const queue = [groupId];
        while (queue.length > 0) {
          const cur = queue.shift()!;
          for (const n of nds) {
            if (n.parentNode === cur) {
              result.add(n.id);
              if (n.type === "groupNode") queue.push(n.id);
            }
          }
        }
        return result;
      };
      const descendants = getDescendants(id);

      return nds.map((n) => {
        if (descendants.has(n.id)) {
          if (newCollapsed) {
            // collapsing: hide all descendants
            return { ...n, hidden: true };
          } else {
            // expanding: only reveal a node if its direct parent is not collapsed
            const parentNode = nds.find((p) => p.id === n.parentNode);
            const parentIsCollapsed =
              parentNode?.data?.collapsed === true && parentNode?.id !== id;
            return { ...n, hidden: parentIsCollapsed };
          }
        }
        if (n.id === id) {
          const bounds = newCollapsed ? null : getChildBounds();
          return {
            ...n,
            data: { ...n.data, collapsed: newCollapsed },
            style: {
              ...n.style,
              width: newCollapsed
                ? (n.style?.width ?? EXPANDED_MIN_WIDTH)
                : (bounds?.width ?? EXPANDED_MIN_WIDTH),
              height: newCollapsed
                ? collapsedHeight
                : (bounds?.height ?? EXPANDED_MIN_HEIGHT),
            },
          };
        }
        return n;
      });
    });
  }, [collapsed, id, setNodes, getChildBounds, collapsedHeight]);

  // A subprocess opened from a compact block (e.g. Grover's algorithm) collapses back
  // into that block instead of into a generic collapsed group.
  const isSubprocess = !!data.subprocess;
  const collapseSubprocess = useCallback(() => {
    const originalNodes = getNodes();
    const originalEdges = getEdges();
    // building blocks opened to the circuit level inside are closed first
    let currentNodes = originalNodes;
    let currentEdges = originalEdges;
    for (;;) {
      const inner = currentNodes.find(
        (n) =>
          n.data?.circuitLevel && isDescendantOf(n, id, currentNodes),
      );
      if (!inner) break;
      const restored = restoreCompactModel(inner, currentNodes, currentEdges);
      currentNodes = restored.nodes;
      currentEdges = restored.edges;
    }
    const self = currentNodes.find((n) => n.id === id);
    if (!self) return;
    if (
      !subprocessHasOnlyGroverBlocks(self, currentNodes) &&
      !window.confirm(
        "Collapsing turns the subprocess back into the compact block. Nodes you added inside the subprocess will be removed. Continue?",
      )
    ) {
      return;
    }
    const result = collapseGroverSubprocess(self, currentNodes, currentEdges);
    // keep the expanded version in the undo history
    useStore.setState((state: any) => ({
      ...appendHistory(state.history, state.historyIndex, {
        nodes: structuredClone(originalNodes),
        edges: structuredClone(originalEdges),
      }),
      redoStack: [],
    }));
    pauseHistory();
    setNodes(result.nodes);
    setEdges(result.edges);
  }, [id, getNodes, getEdges, setNodes, setEdges]);

  // A block opened to its circuit level (e.g. QFT, Grover Oracle, Prepare State)
  // collapses back into that block, with its settings and connections.
  const isCircuitLevel = !!data.circuitLevel;
  const collapseToBlock = useCallback(() => {
    const currentNodes = getNodes();
    const currentEdges = getEdges();
    const self = currentNodes.find((n) => n.id === id);
    if (!self) return;
    if (
      circuitLevelChanged(self, currentNodes) &&
      !window.confirm(
        "The gates in this group were changed. Collapsing restores the original block and discards these changes. Continue?",
      )
    ) {
      return;
    }
    const result = restoreCompactModel(self, currentNodes, currentEdges);
    // keep the circuit-level version in the undo history
    useStore.setState((state: any) => ({
      ...appendHistory(state.history, state.historyIndex, {
        nodes: structuredClone(currentNodes),
        edges: structuredClone(currentEdges),
      }),
      redoStack: [],
    }));
    pauseHistory();
    setNodes(result.nodes);
    setEdges(result.edges);
  }, [id, getNodes, getEdges, setNodes, setEdges]);

  // A group recognized as a state preparation (e.g. "Bell state Φ⁺") collapses into a
  // Prepare State block, which can be expanded back into this circuit.
  const statePreparation = data.statePreparation as
    | { quantumStateName: string; label: string; kind?: string }
    | undefined;
  const collapseToPrepareState = useCallback(() => {
    const currentNodes = getNodes();
    const currentEdges = getEdges();
    const self = currentNodes.find((n) => n.id === id);
    if (!self) return;
    if (
      statePreparationGroupChanged(self, currentNodes, currentEdges) &&
      !window.confirm(
        `The circuit in this group was changed after it was recognized as ${self.data.statePreparation.label}. Collapsing replaces it with ${compactFormName(self.data.statePreparation)} for ${self.data.statePreparation.label}. Continue?`,
      )
    ) {
      return;
    }
    const result = collapseStatePreparationGroup(
      self,
      currentNodes,
      currentEdges,
    );
    // keep the circuit-level version in the undo history
    useStore.setState((state: any) => ({
      ...appendHistory(state.history, state.historyIndex, {
        nodes: structuredClone(currentNodes),
        edges: structuredClone(currentEdges),
      }),
      redoStack: [],
    }));
    pauseHistory();
    setNodes(result.nodes);
    setEdges(result.edges);
  }, [id, getNodes, getEdges, setNodes, setEdges]);

  const handleToggleLock = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const newLocked = !locked;
      setNodes((nds: Node[]) =>
        nds.map((n) => {
          if (n.parentNode === id)
            return { ...n, draggable: !newLocked, connectable: !newLocked };
          if (n.id === id)
            return { ...n, data: { ...n.data, locked: newLocked } };
          return n;
        }),
      );
    },
    [locked, id, setNodes],
  );

  const handleUngroup = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const groupNode = getNodes().find((n) => n.id === id);
      if (!groupNode) return;
      setNodes((nds: Node[]) =>
        nds
          .filter((n) => n.id !== id)
          .map((n) => {
            if (n.parentNode === id) {
              return {
                ...n,
                parentNode: undefined,
                extent: undefined,
                hidden: false,
                draggable: true,
                connectable: true,
                position: {
                  x: n.position.x + groupNode.position.x,
                  y: n.position.y + groupNode.position.y,
                },
              };
            }
            // Clean up data.inputs references pointing at the now deleted group ID, e.g. when
            // this node was fed from the group through an output proxy handle. This mirrors the
            // cleanup in deleteNode in contextMenu.tsx; without it, stale entries remain and can
            // wrongly influence later connections and analyses.
            if (
              Array.isArray(n.data?.inputs) &&
              n.data.inputs.some((inp: any) => inp?.id === id)
            ) {
              return {
                ...n,
                data: {
                  ...n.data,
                  inputs: n.data.inputs.filter((inp: any) => inp?.id !== id),
                },
              };
            }
            return n;
          }),
      );
      // Clean up external edges that pointed at the proxy handles of THE GROUP itself
      // (source/target === groupId). Without this they stay behind as stale entries in the
      // edge array even though the group no longer exists, and they block new connections to
      // the now independent child nodes, e.g. because a later edgeExists check wrongly treats
      // the same targetHandle as already occupied. Internal edges between the child nodes are
      // not affected and are kept unchanged.
      setEdges((eds: Edge[]) =>
        eds.filter((edge) => edge.source !== id && edge.target !== id),
      );
    },
    [id, setNodes, setEdges, getNodes],
  );

  const handleLabelBlur = () => {
    setIsEditingLabel(false);
    updateNodeValue(id, "label", editableLabel);
  };

  const handleLabelKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleLabelBlur();
    if (e.key === "Escape") {
      setIsEditingLabel(false);
      setEditableLabel(data.label || "Group");
    }
  };

  // distribute the handles evenly along the vertical axis
  const handleTop = (index: number, total: number): string => {
    if (total === 1) return "50%";
    const step = 70 / (total + 1);
    return `${15 + step * (index + 1)}%`;
  };

  // remote highlight: indicates whether another user currently has this node selected
  const [remoteHighlightColor, setRemoteHighlightColor] = useState<
    string | null
  >(null);
  const [_selectingUserName, setSelectingUserName] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const checkRemoteSelection = () => {
      let foundColor: string | null = null;
      let foundName: string | null = null;

      awareness.getStates().forEach((state: any) => {
        if (state.cursor && state.cursor.selectedNodeId === id) {
          foundColor = state.cursor.color;
          foundName = state.cursor.name;
        }
      });

      setRemoteHighlightColor(foundColor);
      setSelectingUserName(foundName);
    };

    checkRemoteSelection();
    awareness.on("change", checkRemoteSelection);
    return () => {
      awareness.off("change", checkRemoteSelection);
    };
  }, [id]);

  return (
    <>
      <NodeResizer
        minWidth={
          collapsed
            ? 150
            : Math.max(
                EXPANDED_MIN_WIDTH,
                getChildBounds()?.width ?? EXPANDED_MIN_WIDTH,
              )
        }
        minHeight={
          collapsed
            ? COLLAPSED_HEIGHT
            : Math.max(
                EXPANDED_MIN_HEIGHT,
                getChildBounds()?.height ?? EXPANDED_MIN_HEIGHT,
              )
        }
        isVisible={selected && !collapsed}
        lineStyle={{ borderColor: color }}
        handleStyle={{ borderColor: color, backgroundColor: "white" }}
      />

      <div
        style={{
          width: "100%",
          height: "100%",
          border: remoteHighlightColor
            ? `2px solid ${remoteHighlightColor}`
            : `2px ${borderStyle} ${color}`,
          borderRadius,
          backgroundColor: locked
            ? `${color}33` // transparenter im Lock-Zustand
            : `${color}${collapsed ? "22" : "0d"}`,
          opacity: locked ? 0.75 : 1,
          position: "relative",
          transition:
            "height 0.2s ease, background-color 0.2s ease, opacity 0.2s ease",
          boxSizing: "border-box",
          overflow: "visible",
          boxShadow: remoteHighlightColor
            ? `0 0 0 3px ${remoteHighlightColor}40, 0 0 12px ${remoteHighlightColor}`
            : undefined,
        }}
      >
        {/* Header */}
        <div
          style={{
            backgroundColor: `${color}33`,
            borderBottom: collapsed ? "none" : `1px dashed ${color}55`,
            borderRadius: collapsed
              ? borderRadius
              : `calc(${borderRadius} - 2px) calc(${borderRadius} - 2px) 0 0`,
            padding: "6px 10px",
            height: "36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            userSelect: "none",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              flex: 1,
              minWidth: 0,
            }}
          >
            <span
              style={{
                backgroundColor: color,
                width: "20px",
                height: "20px",
                borderRadius: "3px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                overflow: "hidden",
              }}
            >
              {groupType === "classical" ? (
                // Zahnrad (Classical)
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              ) : (
                // Atom (Quantum / Mixed)
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="1" />
                  <ellipse cx="12" cy="12" rx="10" ry="4" />
                  <ellipse
                    cx="12"
                    cy="12"
                    rx="10"
                    ry="4"
                    transform="rotate(60 12 12)"
                  />
                  <ellipse
                    cx="12"
                    cy="12"
                    rx="10"
                    ry="4"
                    transform="rotate(120 12 12)"
                  />
                </svg>
              )}
            </span>
            {isEditingLabel ? (
              <input
                autoFocus
                value={editableLabel}
                onChange={(e) => setEditableLabel(e.target.value)}
                onBlur={handleLabelBlur}
                onKeyDown={handleLabelKeyDown}
                onClick={(e) => e.stopPropagation()}
                style={{
                  fontSize: "18px",
                  fontWeight: 600,
                  color,
                  background: "transparent",
                  border: "none",
                  borderBottom: `1px solid ${color}`,
                  outline: "none",
                  flex: 1,
                  minWidth: 0,
                }}
              />
            ) : (
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 600,
                  color,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  flex: 1,
                  cursor: "text",
                }}
                onDoubleClick={() => setIsEditingLabel(true)}
                title="Double-click to edit"
              >
                <BlockTitle label={data.label || "Group"} />
              </span>
            )}
          </div>

          <span
            title={groupExplanation}
            aria-label="About this group"
            style={{
              flexShrink: 0,
              width: "18px",
              height: "18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "50%",
              border: `1px solid ${color}66`,
              color,
              fontSize: "11px",
              fontWeight: 700,
              fontStyle: "italic",
              fontFamily: "serif",
              marginRight: "6px",
              cursor: "help",
              userSelect: "none",
            }}
          >
            i
          </span>

          {collapsed && childNodes.length > 0 && (
            <span
              style={{
                fontSize: "10px",
                color: `${color}99`,
                marginRight: "6px",
                flexShrink: 0,
              }}
            >
              {childNodes.length} Node{childNodes.length !== 1 ? "s" : ""}
            </span>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              if (isSubprocess) collapseSubprocess();
              else if (isCircuitLevel) collapseToBlock();
              else if (statePreparation) collapseToPrepareState();
              else toggleCollapse();
            }}
            style={{
              flexShrink: 0,
              width: "20px",
              height: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "4px",
              fontSize: "11px",
              fontWeight: "bold",
              backgroundColor: `${color}33`,
              color,
              border: `1px solid ${color}66`,
              cursor: "pointer",
              lineHeight: 1,
            }}
            title={
              isSubprocess
                ? "Collapse to the compact block"
                : isCircuitLevel
                  ? "Collapse the circuit level back into the low-code block"
                  : statePreparation
                  ? `Collapse to the compact low-code model: ${compactFormName(statePreparation)} (${statePreparation.label}). Expand the block to get the circuit back.`
                  : collapsed
                  ? "Expand"
                  : "Collapse"
            }
          >
            {collapsed ? "▸" : "▾"}
          </button>

          <button
            onClick={handleToggleLock}
            style={{
              flexShrink: 0,
              width: "20px",
              height: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "4px",
              fontSize: "11px",
              backgroundColor: locked ? `${color}33` : `${color}22`,
              color: color,
              border: `1px solid ${color}66`,
              cursor: "pointer",
              lineHeight: 1,
              marginLeft: "2px",
              opacity: locked ? 1 : 0.7,
            }}
            title={locked ? "Unlock group" : "Lock group"}
          >
            {locked ? "🔒" : "🔓"}
          </button>

          <button
            onClick={handleUngroup}
            style={{
              flexShrink: 0,
              width: "20px",
              height: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "4px",
              fontSize: "11px",
              fontWeight: "bold",
              backgroundColor: "#fee2e2",
              color: "#ef4444",
              border: "1px solid #fca5a5",
              cursor: "pointer",
              lineHeight: 1,
              marginLeft: "4px",
            }}
            title="Ungroup"
          >
            ×
          </button>
        </div>
      </div>

      {/* While a port is hovered: dashed link from the group port to the port of the
          inner node it reflects, which is ringed. Drawing only, not an edge. */}
      {hoveredLink && (
        <svg
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            overflow: "visible",
            pointerEvents: "none",
            zIndex: 5,
          }}
        >
          <line
            x1={hoveredLink.port.type === "target" ? 0 : "100%"}
            y1={handleTop(hoveredLink.port.index, hoveredLink.port.total)}
            x2={hoveredLink.inner.x}
            y2={hoveredLink.inner.y}
            stroke={hoveredLink.port.color}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
          <circle
            cx={hoveredLink.inner.x}
            cy={hoveredLink.inner.y}
            r={11}
            fill="none"
            stroke={hoveredLink.port.color}
            strokeWidth={2}
          />
        </svg>
      )}

      {/* Proxy handles: inputs on the left, outputs on the right, each named after
          the port of the node inside the group that it reflects */}
      {[...proxyInputs, ...proxyOutputs].map((h) => {
        const isInput = h.type === "target";
        const top = handleTop(h.index, h.total);
        const hint = h.taken
          ? `${h.description} Already connected on the node inside the group.`
          : h.description;
        const hovered = hoveredPort === h.id;
        const hover = {
          onMouseEnter: () => setHoveredPort(h.id),
          onMouseLeave: () =>
            setHoveredPort((current) => (current === h.id ? null : current)),
        };
        return (
          <Fragment key={`${h.type}-${h.id}`}>
            <Handle
              type={h.type}
              id={h.id}
              position={isInput ? Position.Left : Position.Right}
              isConnectable={!h.taken}
              title={hint}
              {...hover}
              style={{
                top,
                backgroundColor: h.color,
                border: "1px solid black",
                width: 13,
                height: 13,
                zIndex: 10,
                borderRadius: h.color === "#F5A843" ? "50%" : 0,
                opacity: h.taken ? 0.35 : 1,
                cursor: h.taken ? "not-allowed" : undefined,
                boxShadow: hovered ? `0 0 0 4px ${h.color}88` : undefined,
              }}
            />
            <span
              title={hint}
              {...hover}
              style={{
                position: "absolute",
                top,
                // above the edge leaving the port, outside the group border
                transform: "translateY(-120%)",
                ...(isInput
                  ? { right: "calc(100% + 6px)", textAlign: "right" as const }
                  : { left: "calc(100% + 6px)" }),
                maxWidth: 150,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                fontSize: 10,
                lineHeight: "12px",
                fontWeight: 600,
                // same color as the port; a thin dark outline keeps the light
                // port colors readable on the canvas
                color: h.color,
                textShadow:
                  "0 0 1px rgba(0,0,0,0.55), 0 0 1px rgba(0,0,0,0.55)",
                opacity: h.taken ? 0.5 : 1,
                textDecoration: h.taken ? "line-through" : undefined,
                pointerEvents: "auto",
                userSelect: "none",
              }}
            >
              {h.label}
            </span>
          </Fragment>
        );
      })}

      {/* Fallback wenn keine Proxy-Handles */}
      {!templatePorts && proxyInputs.length === 0 && groupHasInputs && (
        <Handle
          type="target"
          id={`groupInput0${id}`}
          position={Position.Left}
          isConnectable={true}
          style={{
            top: "50%",
            backgroundColor: getHandleColor(
              `${groupType === "classical" ? "classical" : "quantum"}Handle`,
            ),
            border: "1px solid black",
            width: 13,
            height: 13,
            zIndex: 10,
            borderRadius: groupType === "classical" ? "50%" : 0,
          }}
        />
      )}
      {!templatePorts && proxyOutputs.length === 0 && (
        <Handle
          type="source"
          id={`groupOutput0${id}`}
          position={Position.Right}
          isConnectable={true}
          style={{
            top: "50%",
            backgroundColor: getHandleColor(
              `${groupType === "classical" ? "classical" : "quantum"}Handle`,
            ),
            border: "1px solid black",
            width: 13,
            height: 13,
            zIndex: 10,
            borderRadius: groupType === "classical" ? "50%" : 0,
          }}
        />
      )}
    </>
  );
});

GroupNode.displayName = "GroupNode";
