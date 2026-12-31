import { QUBONode } from "../constants";

const ROWS_IN_BRACKETS = /^\[[^[\]]*\](?:\s*(?:,\s*)?\[[^[\]]*\])*$/;

/** Texts of the matrix rows, without brackets. */
function splitRows(text: string): string[] {
  if (!/[[\]]/.test(text)) {
    return text.split("\n").filter((row) => row.trim());
  }
  const rows = /^\[\s*\[[^]*\]\s*\]$/.test(text)
    ? text.slice(1, -1).trim()
    : text;
  if (!ROWS_IN_BRACKETS.test(rows)) {
    throw new Error(
      "The brackets of the QUBO matrix are not valid. Expected rows like [[-1, 2], [0, -1]].",
    );
  }
  return [...rows.matchAll(/\[([^[\]]*)\]/g)].map(([, row]) => row);
}

function parseRow(row: string, index: number): number[] {
  return row
    .trim()
    .split(/\s*,\s*|\s+/)
    .map((entry) => {
      if (!entry) {
        throw new Error(
          `Row ${index + 1} of the QUBO matrix has an empty entry.`,
        );
      }
      const value = Number(entry);
      if (!Number.isFinite(value)) {
        throw new Error(
          `'${entry}' in row ${index + 1} of the QUBO matrix is not a finite number.`,
        );
      }
      return value;
    });
}

/** Number of variable pairs with Q[i][j] + Q[j][i] other than 0. */
export function countCouplings(matrix: number[][]): number {
  return matrix.reduce(
    (total, row, i) =>
      total + row.filter((q, j) => j > i && q + matrix[j][i] !== 0).length,
    0,
  );
}

/**
 * Parses a QUBO matrix, written with one row per line or in brackets like
 * [[-1, 2], [0, -1]]. Entries are separated by commas or spaces.
 */
export function parseQubo(text: string): number[][] {
  if (!text.trim()) throw new Error("The QUBO matrix is empty.");

  const matrix = splitRows(text.trim()).map(parseRow);
  const size = matrix.length;
  const wrongRow = matrix.findIndex((row) => row.length !== size);
  if (wrongRow !== -1) {
    throw new Error(
      `The QUBO matrix must be square, but it has ${size} row(s) and row ${wrongRow + 1} has ${matrix[wrongRow].length} number(s).`,
    );
  }
  if (size < 2) throw new Error("The QUBO needs at least 2 variables.");
  if (countCouplings(matrix) === 0) {
    throw new Error(
      "The QUBO needs at least one coupling: Q[i][j] + Q[j][i] must not be 0 for at least two variables.",
    );
  }
  return matrix;
}

/** Error message for an invalid QUBO matrix, null if it is valid. */
export function quboError(text: string): string | null {
  try {
    parseQubo(text);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

export const quboHandle = (nodeId: string) =>
  `classicalHandleQUBOInput0${nodeId}`;

/** Matrix connected to a QUBO block, null if nothing is connected. */
export function quboText(
  nodeId: string,
  nodes: { id: string; data: any }[],
  edges: { target: string; targetHandle?: string | null; source: string }[],
): string | null {
  const edge = edges.find(
    (e) => e.target === nodeId && e.targetHandle === quboHandle(nodeId),
  );
  if (!edge) return null;
  const value = nodes.find((n) => n.id === edge.source)?.data.value ?? "";
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** Algorithms of a QUBO block, with the label of their own block in the palette. */
export const ALGORITHMS = [
  { value: "QAOA", label: "QAOA", blockLabel: "QAOA Ansatz" },
  { value: "VQE", label: "VQE", blockLabel: "VQE Ansatz" },
];

const ALL_ALGORITHMS = ALGORITHMS.map(({ value }) => value);

/**
 * Algorithms in the mappings of the active domain profile, all algorithms if no
 * profile is active.
 */
export function profileAlgorithms(state: {
  domainProfile: string;
  allDomainProfiles: { name: string; domainBlocks: Record<string, any> }[];
}): string[] {
  const profile = state.allDomainProfiles.find(
    ({ name }) => name === state.domainProfile,
  );
  if (!profile) return ALL_ALGORITHMS;
  const mappings = Object.values(profile.domainBlocks ?? {})
    .flatMap((category) => category?.content ?? [])
    .flatMap((block) => (block.mapping ?? []).flat());
  return ALGORITHMS.filter(
    ({ value, blockLabel }) =>
      mappings.includes(value) || mappings.includes(blockLabel),
  ).map(({ value }) => value);
}

/** Algorithms the backend selects from, all if the domain profile has none. */
export const selectableAlgorithms = (fromProfile: string[] = []) =>
  fromProfile.length ? fromProfile : ALL_ALGORITHMS;

/** Maximum time to wait for a model that selects a quantum computer. */
export const QPU_SELECTION_TIMEOUT_MS = 25 * 60 * 1000;

/** Whether the backend asks the NISQ Analyzer for a model, which can take minutes. */
export const selectsQpu = (nodes: { type?: string; data: any }[]) =>
  nodes.some(
    ({ type, data }) =>
      type === QUBONode &&
      (data.algorithm || "automatic") === "automatic" &&
      data.runOn === "quantum_computer",
  );
