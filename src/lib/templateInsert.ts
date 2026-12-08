import { Node, Edge } from "reactflow";
import { v4 as uuid } from "uuid";
import {
  hadamard_test_imaginary_part,
  hadamard_test_real_part,
  quantum_k_means,
} from "../constants";

const GROUP_PADDING_X = 30;
// room for the group header
const GROUP_PADDING_TOP = 60;
const GROUP_PADDING_BOTTOM = 30;

/** A port of a template group: a real handle id inside the template, with a name. */
export interface TemplatePort {
  id: string;
  label: string;
  description: string;
}

/**
 * The ports a template group shows instead of the ones derived from its free handles,
 * given as real handle ids of the nodes inside the template (with the template's own
 * node ids; they are remapped together with the nodes).
 */
export interface TemplatePorts {
  inputs: TemplatePort[];
  outputs: TemplatePort[];
  groupType?: "quantum" | "classical" | "mixed";
}

const findNode = (nodes: Node[], pred: (n: Node) => boolean) =>
  nodes.find(pred)?.id;

// Hadamard test (real and imaginary part): no classical input, the measurement result
// as classical output, and the measured ancilla qubit and the target register as
// quantum outputs.
const hadamardTestPorts =
  (part: "real" | "imaginary") =>
  (nodes: Node[]): TemplatePorts | null => {
    const measurement = findNode(nodes, (n) => n.type === "measurementNode");
    const cnot = findNode(
      nodes,
      (n) => n.type === "gateNode" && n.data?.label === "CNOT",
    );
    if (!measurement || !cnot) return null;
    const value = part === "real" ? "Re⟨ψ|U|ψ⟩" : "Im⟨ψ|U|ψ⟩";
    return {
      inputs: [],
      outputs: [
        {
          id: `classicalHandlemeasurementNodeOutput0${measurement}`,
          label: "Result",
          description: `Classical result of measuring the ancilla qubit: P(0) − P(1) = ${value}.`,
        },
        {
          id: `quantumHandlemeasurementNodeOutput1${measurement}`,
          label: "Ancilla qubit",
          description: "The ancilla qubit after its measurement.",
        },
        {
          id: `quantumHandleGateOutput1${cnot}`,
          label: "Target register",
          description:
            "The register prepared by Prepare State, after the controlled operation.",
        },
      ],
    };
  };

const TEMPLATE_PORTS: Record<string, (nodes: Node[]) => TemplatePorts | null> = {
  [hadamard_test_real_part]: hadamardTestPorts("real"),
  [hadamard_test_imaginary_part]: hadamardTestPorts("imaginary"),
  // Quantum k-means: hybrid group whose only port is the clustering result
  [quantum_k_means]: (nodes) => {
    const plugin = findNode(nodes, (n) => n.type === "pluginNode");
    if (!plugin) return null;
    return {
      inputs: [],
      outputs: [
        {
          id: `classicalHandlepluginNodeOutput0${plugin}`,
          label: "Clusters",
          description:
            "The cluster assignment computed by the quantum k-means clustering.",
        },
      ],
      groupType: "mixed",
    };
  },
};

const nodeSize =(n: Node, axis: "width" | "height"): number =>
  (n.style?.[axis] as number) ?? n[axis] ?? (axis === "width" ? 150 : 100);

/**
 * Turns a template flow into nodes and edges that can be added to the current model
 * without replacing it: every node and edge gets a fresh id (also where the id is part
 * of a handle id or stored in node data), and the template's top-level nodes are put
 * into a new group at the given position, so the template can be collapsed as a whole.
 */
export function buildTemplateInsertion(
  flow: any,
  position: { x: number; y: number },
  label: string,
): { nodes: Node[]; edges: Edge[] } {
  const templateNodes: Node[] = flow?.nodes ?? [];
  const templateEdges: Edge[] = flow?.initialEdges ?? flow?.edges ?? [];
  if (templateNodes.length === 0) return { nodes: [], edges: [] };

  // map every old id to a new one; ids are replaced everywhere in the serialized flow,
  // since node ids are also embedded in handle ids and node data
  const idMap = new Map<string, string>();
  for (const n of templateNodes) idMap.set(n.id, uuid());
  for (const e of templateEdges) if (e.id) idMap.set(e.id, uuid());

  // long ids are replaced as substrings (they occur inside handle ids); short ids
  // could match unrelated text, so those are only replaced in id fields below
  const longIds = [...idMap.keys()]
    .filter((id) => id.length >= 8)
    .toSorted((a, b) => b.length - a.length);
  const ports = TEMPLATE_PORTS[label]?.(templateNodes) ?? null;
  let serialized = JSON.stringify({
    nodes: templateNodes,
    edges: templateEdges,
    ports,
  });
  for (const oldId of longIds) {
    serialized = serialized.split(oldId).join(idMap.get(oldId)!);
  }
  const remapped = JSON.parse(serialized) as {
    nodes: Node[];
    edges: Edge[];
    ports: TemplatePorts | null;
  };
  const mapShort = (id?: string) =>
    id && id.length < 8 && idMap.has(id) ? idMap.get(id)! : id;

  const nodes = remapped.nodes.map((n) => ({
    ...n,
    id: mapShort(n.id)!,
    parentNode: mapShort(n.parentNode),
  }));
  const edges = remapped.edges.map((e) => ({
    ...e,
    id: mapShort(e.id) ?? uuid(),
    source: mapShort(e.source)!,
    target: mapShort(e.target)!,
    selected: false,
  }));

  // bounding box of the template's top-level nodes
  const topLevel = nodes.filter((n) => !n.parentNode);
  const minX = Math.min(...topLevel.map((n) => n.position.x));
  const minY = Math.min(...topLevel.map((n) => n.position.y));
  const maxX = Math.max(
    ...topLevel.map((n) => n.position.x + nodeSize(n, "width")),
  );
  const maxY = Math.max(
    ...topLevel.map((n) => n.position.y + nodeSize(n, "height")),
  );

  const description: string | undefined =
    (Array.isArray(flow?.metadata) ? flow.metadata[0] : flow?.metadata)
      ?.description || undefined;

  const groupId = uuid();
  const groupNode: Node = {
    id: groupId,
    type: "groupNode",
    position: { x: position.x, y: position.y },
    style: {
      width: maxX - minX + 2 * GROUP_PADDING_X,
      height: maxY - minY + GROUP_PADDING_TOP + GROUP_PADDING_BOTTOM,
    },
    data: {
      label,
      collapsed: false,
      color: "#6366f1",
      childCount: topLevel.length,
      isGroup: true,
      ...(remapped.ports && { templatePorts: remapped.ports }),
      ...(description && { description }),
    },
    draggable: true,
    selectable: true,
    selected: false,
    zIndex: -1,
  };

  const children = nodes.map((n) => {
    // React Flow recomputes these, so they are left out of the copy
    const rest: any = { ...n };
    delete rest.positionAbsolute;
    delete rest.dragging;
    if (n.parentNode) return { ...rest, selected: false };
    return {
      ...rest,
      parentNode: groupId,
      extent: undefined,
      selected: false,
      position: {
        x: n.position.x - minX + GROUP_PADDING_X,
        y: n.position.y - minY + GROUP_PADDING_TOP,
      },
    };
  });

  // parents have to come before their children
  return { nodes: [groupNode, ...children], edges };
}
