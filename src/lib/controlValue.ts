import type { Edge, Node } from "reactflow";

/** Number of control qubits per gate, the controls are always the first inputs. */
const CONTROL_COUNTS: Record<string, number> = {
  CNOT: 1,
  CY: 1,
  CZ: 1,
  CH: 1,
  CU: 1,
  "CP(λ)": 1,
  "CRX(θ)": 1,
  "CRY(θ)": 1,
  "CRZ(θ)": 1,
  CSWAP: 1,
  Toffoli: 2,
};

/**
 * Value each control qubit must have for the gate to act, e.g. ["1"] for a normal CNOT
 * and ["0", "1"] for a Toffoli gate with "01". Empty if the gate has no control.
 */
export function controlValues(data: {
  label?: unknown;
  controlValue?: unknown;
}): string[] {
  const label = String(data.label ?? "");
  const text = String(data.controlValue ?? "");
  // without a stored value CU is controlled on 0, all other gates on 1
  const fallback = label === "CU" ? "0" : "1";
  return Array.from({ length: CONTROL_COUNTS[label] ?? 0 }, (_, i) =>
    text[i] === "0" || text[i] === "1" ? text[i] : fallback,
  );
}

function connect(from: Node, fromPort: number, to: Node, toPort: number): Edge {
  return {
    id: `${from.id}-${to.id}`,
    source: from.id,
    sourceHandle: `quantumHandleGateOutput${fromPort}${from.id}`,
    target: to.id,
    targetHandle: `quantumHandleGateInput${toPort}${to.id}`,
  };
}

/**
 * The backend gates only act on control value 1. For a control on 0, this puts an X gate
 * before and after the control qubit. CU is left out, the backend knows its control value.
 */
export function expandZeroControls(
  nodes: Node[],
  edges: Edge[],
): { nodes: Node[]; edges: Edge[] } {
  const newNodes: Node[] = [];
  let newEdges = edges;

  for (const node of nodes) {
    const values =
      node.type === "gateNode" &&
      node.data.label !== "CU" &&
      !node.data.implementation
        ? controlValues(node.data)
        : [];
    const before: Node[] = [];
    const after: Node[] = [];

    values.forEach((value, i) => {
      if (value !== "0") return;
      const inputHandle = `quantumHandleGateInput${i}${node.id}`;
      const outputHandle = `quantumHandleGateOutput${i}${node.id}`;
      const xGate = (id: string, data: Record<string, any> = {}): Node => ({
        ...node,
        id,
        data: {
          label: "X",
          inputs: [],
          outputs: [],
          scope: node.data.scope,
          ...data,
        },
      });
      const first = xGate(`${node.id}-x-before-${i}`);
      // the names of the control output belong to the last gate on the qubit
      const last = xGate(`${node.id}-x-after-${i}`);
      const output = node.data.outputs?.[i];
      if (output) last.data.outputs = [output];
      last.data.inputs = (node.data.inputs ?? [])
        .filter((input: any) => input.targetHandle === inputHandle)
        .map((input: any) => ({
          ...input,
          targetHandle: `quantumHandleGateInput0${last.id}`,
        }));
      before.push(first);
      after.push(last);

      newEdges = [
        ...newEdges.map((edge) => {
          if (edge.target === node.id && edge.targetHandle === inputHandle) {
            return {
              ...edge,
              target: first.id,
              targetHandle: `quantumHandleGateInput0${first.id}`,
            };
          }
          if (edge.source === node.id && edge.sourceHandle === outputHandle) {
            return {
              ...edge,
              source: last.id,
              sourceHandle: `quantumHandleGateOutput0${last.id}`,
            };
          }
          return edge;
        }),
        connect(first, 0, node, i),
        connect(node, i, last, 0),
      ];
    });
    newNodes.push(...before, node, ...after);
  }
  return { nodes: newNodes, edges: newEdges };
}
