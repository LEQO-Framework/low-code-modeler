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

export const DEFAULT_LAYERS = "1, 2";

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

/** An algorithm with its number of layers. */
export interface Candidate {
  algorithm: "QAOA" | "VQE";
  layers: number;
}

function parseLayers(text: string, algorithm: string): number[] {
  const layers = text.split(",").map((entry) => entry.trim());
  if (!layers.every((entry) => /^0*[1-9]\d*$/.test(entry))) {
    throw new Error(
      `The layers of ${algorithm} must be whole numbers of at least 1, like '1, 2'.`,
    );
  }
  return [...new Set(layers.map(Number))].sort((a, b) => a - b);
}

/** Algorithms and layers of a QUBO block from which one is selected. */
export function quboCandidates(data: any): Candidate[] {
  const candidates: Candidate[] = [];
  if (data?.useQaoa ?? true) {
    parseLayers(data?.qaoaLayers ?? DEFAULT_LAYERS, "QAOA").forEach((layers) =>
      candidates.push({ algorithm: "QAOA", layers }),
    );
  }
  if (data?.useVqe ?? true) {
    parseLayers(data?.vqeLayers ?? DEFAULT_LAYERS, "VQE").forEach((layers) =>
      candidates.push({ algorithm: "VQE", layers }),
    );
  }
  if (candidates.length === 0) {
    throw new Error("Choose at least one algorithm.");
  }
  return candidates;
}

/** Error message for invalid algorithms or layers, null if they are valid. */
export function candidatesError(data: any): string | null {
  try {
    quboCandidates(data);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}
