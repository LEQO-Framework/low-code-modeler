/**
 * Computed values of a domain block: values a domain profile derives from the blocks
 * of a model, shown on the block and checked when the model is validated. For example,
 * the Phase Retrieval profile computes the qubits and parameters of the matrix product
 * state from the image size and the bond dimension, and warns when they exceed the
 * available QPUs.
 *
 * The profile defines them as formulas (see expression.ts), the platform only
 * evaluates them:
 *
 * ```json
 * "computedValues": {
 *   "title": "Quantum resources",
 *   "inputs": {
 *     "N": { "block": "Image", "property": "size", "aggregate": "max" },
 *     "chi": { "block": "Bond Dimension (χ)", "property": "Value" }
 *   },
 *   "values": [{ "name": "qubits", "expression": "2 * ceil(log2(N)) + ceil(log2(chi))" }],
 *   "display": ["Qubits: **{qubits}**"],
 *   "warnings": [{ "when": "qubits > 54", "message": "needs {qubits} qubits" }]
 * }
 * ```
 *
 * Inputs are read from the blocks upstream of the block (connected directly or
 * through other blocks), identified by their block name, or from the block itself
 * (`"block": "self"`).
 */
import {
  ExpressionError,
  evaluateExpression,
  expressionVariables,
} from "./expression";

export interface ComputedValueInput {
  /** Name of the block the value is read from, "self" for the block itself. */
  block: string;
  /** Property of that block. */
  property: string;
  /** Several such blocks upstream: combine their values (default: first). */
  aggregate?: "first" | "min" | "max" | "sum";
}

export interface ComputedValuesDefinition {
  /** Heading of the values on the block. */
  title?: string;
  inputs: Record<string, ComputedValueInput>;
  /** Computed in order, a value can use the inputs and the values before it. */
  values: { name: string; expression: string }[];
  /**
   * Lines shown on the block. {name} inserts a value, {name:2} with 2 decimals; text
   * in **…** is bold.
   */
  display?: string[];
  /** Shown on the block and reported as warning by the validation. */
  warnings?: { when: string; message: string }[];
}

export interface ComputedValuesResult {
  title?: string;
  /** Inputs that are missing or not numbers (nothing can be computed). */
  missing: string[];
  values: Record<string, number>;
  lines: string[];
  warnings: string[];
  /** Errors in the formulas of the profile. */
  errors: string[];
}

const toNumber = (value: unknown): number | undefined => {
  const text = String(value ?? "")
    .trim()
    .replace(",", ".");
  if (text === "") return undefined;
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
};

/** Inserts the values into a text: {name} or {name:digits}. */
export function formatComputedText(
  template: string,
  values: Record<string, number>,
): string {
  return template.replace(
    /\{([A-Za-z_][A-Za-z_0-9]*)(?::(\d+))?\}/g,
    (match, name: string, digits?: string) => {
      if (!Object.hasOwn(values, name)) return match;
      const value = values[name];
      if (digits !== undefined) return value.toFixed(Number(digits));
      return Number.isInteger(value)
        ? value.toLocaleString("en-US")
        : String(Math.round(value * 1000) / 1000);
    },
  );
}

/** Values of the input blocks upstream of the node (breadth-first, nearest first). */
function upstreamBlocks(nodeId: string, nodes: any[], edges: any[]): any[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const seen = new Set<string>([nodeId]);
  const queue = [nodeId];
  const found: any[] = [];
  for (
    let current = queue.shift();
    current !== undefined;
    current = queue.shift()
  ) {
    for (const edge of edges) {
      if (edge.target !== current || seen.has(edge.source)) continue;
      seen.add(edge.source);
      queue.push(edge.source);
      const node = byId.get(edge.source);
      if (node) found.push(node);
    }
  }
  return found;
}

function inputValue(
  input: ComputedValueInput,
  self: any,
  upstream: any[],
): number | undefined {
  const sources =
    input.block === "self"
      ? [self]
      : upstream.filter((node) => node?.data?.label === input.block);
  const values = sources
    .map((node) => toNumber(node?.data?.propertyValues?.[input.property]))
    .filter((value): value is number => value !== undefined);
  if (values.length === 0) return undefined;
  switch (input.aggregate) {
    case "min":
      return Math.min(...values);
    case "max":
      return Math.max(...values);
    case "sum":
      return values.reduce((a, b) => a + b, 0);
    default:
      return values[0];
  }
}

/** Evaluates the computed values of a block of a model. */
export function computeValues(
  definition: ComputedValuesDefinition,
  nodeId: string,
  nodes: any[],
  edges: any[],
): ComputedValuesResult {
  const result: ComputedValuesResult = {
    title: definition.title,
    missing: [],
    values: {},
    lines: [],
    warnings: [],
    errors: [],
  };
  const self = nodes.find((n) => n.id === nodeId);
  const upstream = upstreamBlocks(nodeId, nodes, edges);
  for (const [name, input] of Object.entries(definition.inputs ?? {})) {
    const value = inputValue(input, self, upstream);
    if (value === undefined) result.missing.push(name);
    else result.values[name] = value;
  }
  if (result.missing.length > 0) return result;

  const run = (what: string, fn: () => void) => {
    try {
      fn();
    } catch (error) {
      if (!(error instanceof ExpressionError)) throw error;
      result.errors.push(`${what}: ${error.message}`);
    }
  };
  for (const { name, expression } of definition.values ?? []) {
    run(`value "${name}"`, () => {
      result.values[name] = evaluateExpression(expression, result.values);
    });
  }
  if (result.errors.length > 0) return result;
  result.lines = (definition.display ?? []).map((line) =>
    formatComputedText(line, result.values),
  );
  for (const warning of definition.warnings ?? []) {
    run(`warning "${warning.when}"`, () => {
      if (evaluateExpression(warning.when, result.values)) {
        result.warnings.push(formatComputedText(warning.message, result.values));
      }
    });
  }
  return result;
}

/**
 * Problems of a definition in the domain profile editor: invalid formulas and unknown
 * variables. Empty if it is valid.
 */
export function validateComputedValues(definition: unknown): string[] {
  if (!definition || typeof definition !== "object") {
    return ["must be an object with inputs, values, display and warnings"];
  }
  const d = definition as ComputedValuesDefinition;
  const problems: string[] = [];
  const known = new Set<string>();
  for (const [name, input] of Object.entries(d.inputs ?? {})) {
    if (!input?.block || !input?.property) {
      problems.push(`input "${name}" needs a block and a property`);
    }
    known.add(name);
  }
  const check = (what: string, expression: string) => {
    try {
      const unknown = expressionVariables(expression).filter(
        (name) => !known.has(name),
      );
      if (unknown.length > 0) {
        problems.push(`${what}: unknown ${unknown.join(", ")}`);
      }
    } catch (error) {
      problems.push(`${what}: ${(error as Error).message}`);
    }
  };
  for (const value of d.values ?? []) {
    if (!value?.name) problems.push("a value has no name");
    check(`value "${value?.name}"`, String(value?.expression ?? ""));
    known.add(value?.name);
  }
  for (const warning of d.warnings ?? []) {
    check(`warning "${warning?.when}"`, String(warning?.when ?? ""));
  }
  return problems;
}
