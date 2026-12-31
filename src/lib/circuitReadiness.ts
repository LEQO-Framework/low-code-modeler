import type { Edge, Node } from "reactflow";
import {
  AlgorithmNode,
  DataTypeNode,
  DeutschJozsaNode,
  GroverDiffuserNode,
  InverseQFTNode,
  MCMTGateNode,
  OperatorNode,
  QAOANode,
  QFTNode,
  QUBONode,
  StatePreparationNode,
  UniversalOracleNode,
  VQENode,
} from "@/constants";
import { isPythonImplementation } from "@/backend";
import { balancedMaskError } from "./deutschJozsa";
import { maxErrorProblem, numbersOf } from "./encodingError";
import { isMatrixEncoding, matrixProblem, timeProblem } from "./matrixEncoding";
import { pauliSumError } from "./pauliSum";
import { quboError, quboText } from "./qubo";

/**
 * Why a block cannot be opened to its circuit level yet, null if it can. The gates are
 * only fixed once the settings and inputs that decide them are there.
 */
export function circuitBlockedReason(
  node: Node,
  nodes: Node[],
  edges: Edge[],
): string | null {
  const { id } = node;
  const data = node.data ?? {};
  const isConnected = (handle: string) =>
    edges.some((e) => e.target === id && e.targetHandle === `${handle}${id}`);

  switch (node.type) {
    case UniversalOracleNode: {
      const marked = String(data.targetStates ?? "").trim();
      if (!marked) return "Enter the elements to mark first.";
      if (!/^\d+(\s*,\s*\d+)*$/.test(marked))
        return "The elements to mark must be numbers, not placeholders.";
      return isConnected("quantumHandleInput0")
        ? null
        : "Connect the register first. Its size decides the gates.";
    }
    case GroverDiffuserNode:
      return isConnected("quantumHandleInput0")
        ? null
        : "Connect the register first. Its size decides the gates.";
    case QFTNode:
    case InverseQFTNode:
      return isConnected("quantumHandleQFTInput0")
        ? null
        : "Connect the register first. Its size decides the gates.";
    case DeutschJozsaNode:
      if (!(Number(data.numQubits ?? 3) >= 1))
        return "Enter the number of qubits first.";
      return (data.oracleType ?? "balanced") === "balanced"
        ? balancedMaskError(
            Number(data.numQubits ?? 3),
            Number(data.balancedMask ?? 5),
          )
        : null;
    case QAOANode:
      return isConnected("classicalHandleQAOAInput0")
        ? null
        : `Connect the ${data.problem === "Max2SAT" ? "clauses" : "edges"} first. They decide the gates.`;
    case VQENode:
      if ((data.problem || "Hamiltonian") !== "Hamiltonian")
        return isConnected("classicalHandleVQEInput1")
          ? null
          : `Connect the ${data.problem === "Max2SAT" ? "clauses" : "edges"} first. They decide the gates.`;
      return pauliSumError(
        data.observable ?? "Z0Z1",
        Number(data.numQubits) || 2,
      );
    case QUBONode: {
      const matrix = quboText(id, nodes, edges);
      return matrix === null
        ? "Connect the QUBO matrix first. It decides the gates."
        : quboError(matrix);
    }
    case OperatorNode: {
      const hasOneInput =
        String(data.label).includes("Min & Max") ||
        data.operator === "~" ||
        data.operator === "INVERT";
      const inputs = hasOneInput ? [0] : [0, 1];
      return inputs.every((i) => isConnected(`quantumHandleOperationInput${i}`))
        ? null
        : `Connect ${hasOneInput ? "the input" : "both inputs"} first. Their sizes decide the gates.`;
    }
    case MCMTGateNode: {
      const controls = Number(data.numControls ?? 1);
      const targets = Number(data.numTargets ?? 1);
      if (!(controls >= 1 && targets >= 1))
        return "Enter the number of controls and targets first.";
      const hasOwnGate =
        controls === 1 ||
        (controls === 2 && /^x$/i.test(String(data.baseGate ?? "X")));
      return targets === 1 && !hasOwnGate
        ? "This is already a single gate with one target."
        : null;
    }
    case AlgorithmNode:
      if (!String(data.implementation ?? "").trim())
        return "Add your OpenQASM code first.";
      return isPythonImplementation(node)
        ? "Python code has no fixed gates to show."
        : null;
    case StatePreparationNode:
      return data.label === "Prepare State"
        ? startStateReason(data)
        : encodingReason(node, nodes, edges);
    default:
      return null;
  }
}

function startStateReason(data: Record<string, any>): string | null {
  const name = String(data.quantumStateName ?? "Bell State φ+");
  if (name.startsWith("Bell")) return null;
  if (name === "Custom State" && !String(data.implementation ?? "").trim())
    return "Add the implementation of your state first.";
  const size = String(data.outputs?.[0]?.size || data.size || "").trim();
  if (!/^[1-9]\d*$/.test(size))
    return "Enter the size first. It decides how many qubits are prepared.";
  return (name === "GHZ" || name === "W-State") && Number(size) < 3
    ? `${name} needs a size of at least 3.`
    : null;
}

function encodingReason(
  node: Node,
  nodes: Node[],
  edges: Edge[],
): string | null {
  const { id, data } = node;
  const input = edges.find(
    (e) =>
      e.target === id &&
      e.targetHandle === `classicalHandleStatePreparationInput0${id}`,
  );
  const isMatrix = isMatrixEncoding(data);
  if (!input)
    return `Connect the ${isMatrix ? "matrix" : "value to encode"} first. It decides the gates.`;
  const source = nodes.find((n) => n.id === input.source);
  if (source?.type === DataTypeNode) {
    if (String(source.data?.value ?? "").trim() === "")
      return `Enter a value in the connected ${source.data?.label ?? "data"} block first.`;
    if (isMatrix) {
      const problem = matrixProblem(numbersOf(source.data.value));
      if (problem) return problem;
    }
  }
  return isMatrix ? timeProblem(data) : maxErrorProblem(data);
}
