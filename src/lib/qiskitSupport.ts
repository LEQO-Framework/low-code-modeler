import type { components } from "../backend.types";

type CompileRequest = components["schemas"]["CompileRequest"];

/** A block the backend cannot export to Qiskit, `nodeId` is null for the whole model. */
export interface QiskitProblem {
  nodeId: string | null;
  reason: string;
}

// The backend compiles the model to OpenQASM 3 and translates that to Qiskit code. The
// translation misses some OpenQASM features (e.g. the gates U, u1, u2 and u3) and ignores
// gate modifiers such as "ctrl @", so the lists below only contain what was checked to
// result in a correct Qiskit circuit. Everything else counts as not supported.
const GATES = new Set(
  (
    "x y z h s sdg t tdg sx id cx cy cz ch swap ccx cswap " +
    "rx ry rz p cp crx cry crz cu"
  ).split(" "),
);
// names of the low-code gates that differ from OpenQASM
const GATE_ALIASES: Record<string, string> = { cnot: "cx", toffoli: "ccx" };
const ENCODINGS = new Set(["basis", "angle"]);
const QUANTUM_STATES = new Set(["ϕ+", "ϕ-", "ψ+", "ψ-", "ghz", "uniform"]);
const OPERATORS = new Set(["+", "-", "&", "|", "^", "~", "==", "min", "max"]);
const ANSATZES = new Set(["HardwareEfficient", "RyRz"]);
const LITERALS = new Set(["int", "float", "bit", "bool", "array"]);
const CONTROL_STRUCTURES = new Set(["if-then-else", "repeat"]);
const ALWAYS_SUPPORTED = new Set([
  "qubit",
  "splitter",
  "merger",
  "measure",
  "qft",
  "qaoa",
  "qubo", // the backend selects QAOA or VQE
  "deutsch-jozsa",
]);

// larger blocks need gates with more than two controls
const MAX_GROVER_QUBITS = 3;
const MAX_BOOLEAN_ORACLE_QUBITS = 2;

/** Blocks of the request that cannot be exported to Qiskit, empty if all are supported. */
export function findQiskitProblems(
  request: Pick<CompileRequest, "nodes" | "edges">,
): QiskitProblem[] {
  return blockProblems(request.nodes, request.edges, false);
}

function blockProblems(
  nodes: any[],
  edges: any[],
  nested: boolean,
): QiskitProblem[] {
  const types = new Map(nodes.map((n) => [n.id, n.type]));
  return nodes.flatMap((node) => {
    const problems: QiskitProblem[] = [];
    const reason = nodeProblem(node, nested);
    if (reason) problems.push({ nodeId: node.id, reason });

    if (LITERALS.has(node.type)) {
      // the values are only inserted into the encoding blocks
      const otherConsumer = edges.some(
        (e) => e.source[0] === node.id && types.get(e.target[0]) !== "encode",
      );
      if (nested) {
        problems.push({
          nodeId: node.id,
          reason: "data blocks inside of control structures are not supported",
        });
      } else if (otherConsumer) {
        problems.push({
          nodeId: node.id,
          reason: "data blocks can only be connected to encoding blocks",
        });
      }
    }

    for (const block of [node.block, node.thenBlock, node.elseBlock]) {
      if (block)
        problems.push(...blockProblems(block.nodes, block.edges, true));
    }
    return problems;
  });
}

function nodeProblem(node: any, nested: boolean): string | null {
  if (nested && CONTROL_STRUCTURES.has(node.type)) {
    return "nested control structures are not supported";
  }
  if (ALWAYS_SUPPORTED.has(node.type) || LITERALS.has(node.type)) return null;

  switch (node.type) {
    case "gate":
    case "gate-with-param":
      return GATES.has(GATE_ALIASES[node.gate] ?? node.gate)
        ? null
        : `the gate ${String(node.gate).toUpperCase()} is not supported`;
    case "encode":
      return ENCODINGS.has(node.encoding)
        ? null
        : `the ${node.encoding} encoding is not supported`;
    case "prepare":
      return QUANTUM_STATES.has(node.quantumState)
        ? null
        : `the ${node.quantumState === "w" ? "W" : node.quantumState} state is not supported`;
    case "operator":
      return OPERATORS.has(node.operator)
        ? null
        : `the operator ${node.operator} is not supported`;
    case "vqe":
      return ANSATZES.has(node.ansatz)
        ? null
        : `the ansatz ${node.ansatz} is not supported`;
    case "grover":
    case "grover-diffuser":
      return tooManyQubits(node, MAX_GROVER_QUBITS);
    case "universal-oracle":
      return tooManyQubits(
        node,
        node.mode === "boolean" ? MAX_BOOLEAN_ORACLE_QUBITS : MAX_GROVER_QUBITS,
      );
    case "if-then-else":
      return isSupportedCondition(node.condition)
        ? null
        : `the condition "${node.condition}" is not supported, compare a measurement result with an integer, e.g. c == 1`;
    case "repeat":
      return node.iterations
        ? null
        : "only a fixed number of repetitions is supported, not a condition";
    case "implementation":
      return node.language === "python"
        ? "Python implementations are not supported"
        : customCodeProblem(node.implementation);
    case "controlled-u":
      return "controlled-U gates with a custom matrix are not supported";
    case "mcmt-gate":
      return "multi-controlled multi-target gates are not supported";
    case "plugin":
      return "machine learning blocks are not supported";
    case "api-connector":
      return "blocks implemented by an API are not supported";
    case "editableNode":
      return "the block has no implementation";
    default:
      return `blocks of type "${node.type}" are not supported`;
  }
}

function tooManyQubits(node: any, max: number): string | null {
  return Number(node.numQubits) <= max
    ? null
    : `only up to ${max} qubits are supported`;
}

/** Comparisons with integers, optionally combined with &&, || and !. */
function isSupportedCondition(condition: string): boolean {
  const bit = /^\s*[A-Za-z_]\w*\s*\[\s*\d+\s*\]\s*$/;
  if (bit.test(condition)) return true;
  const comparison =
    /[A-Za-z_]\w*\s*(\[\s*\d+\s*\]\s*)?(==|!=|<=|>=|<|>)\s*\d+(?![\w.])/g;
  if (condition.includes("@")) return false; // marks the comparisons below
  const rest = condition.replace(comparison, "@");
  return rest.includes("@") && /^(\s|@|&&|\|\||!|\(|\))+$/.test(rest);
}

/** Checks custom OpenQASM code, returns the first thing that is not supported. */
function customCodeProblem(code: string): string | null {
  const statements = code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/^\s*@.*$/gm, "") // annotations such as @leqo.input 0
    // "}" ends a statement, but not in an index set such as q[{0, 1}]
    .replace(/\[\s*\{([^{}]*)\}\s*\]/g, "[$1]")
    .split(/[;{}]/)
    .map((s) => s.trim().replace(/\s+/g, " "))
    .filter(Boolean);

  const gates = new Set(GATES);
  const names = new Set(["pi"]);
  for (const statement of statements) {
    const gate = statement.match(/^gate (\w+) ?(?:\(([^)]*)\))?/);
    if (gate) {
      gates.add(gate[1]);
      for (const name of (gate[2] ?? "").split(",")) names.add(name.trim());
    }
    const input = statement.match(/^input (?:float|angle)(?:\[\d+\])? (\w+)$/);
    if (input) names.add(input[1]);
  }

  const unsupported = statements.find((s) => !isSupported(s, gates, names));
  return unsupported === undefined
    ? null
    : `the OpenQASM code "${unsupported}" is not supported`;
}

function isSupported(
  statement: string,
  gates: Set<string>,
  names: Set<string>,
): boolean {
  if (
    /^(OPENQASM|include|gate|let|reset) ?\S/.test(statement) ||
    /^(qubit|bit) ?(\[[^\]]+\])? ?\w+$/.test(statement) ||
    /^(qreg|creg) \w+ ?(\[[^\]]+\])?$/.test(statement) ||
    /^input (float|angle)(\[\d+\])? \w+$/.test(statement) ||
    /^(bit ?(\[[^\]]+\])? ?)?\w+ ?(\[[^\]]+\])? ?= ?measure [^=]+$/.test(
      statement,
    ) ||
    /^measure [^=]+->[^=]+$/.test(statement) ||
    statement === "else"
  ) {
    return true;
  }

  const branch = statement.match(/^if ?\((.*)\)$/);
  if (branch) return isSupportedCondition(branch[1]);

  // everything else has to be a gate; modifiers contain an "@"
  const gate = statement.match(/^([A-Za-z_]\w*) ?(?:\((.*)\))? ?([^()@=]+)$/);
  if (!gate || !gates.has(gate[1])) return false;
  const angles = gate[2] ?? "";
  return (
    /^[\w\s.+\-*/(),]*$/.test(angles) &&
    !/\*\*|[A-Za-z_]\w*\s*\(/.test(angles) &&
    (angles.match(/(?<![\w.])[A-Za-z_]\w*/g) ?? []).every((n) => names.has(n))
  );
}
