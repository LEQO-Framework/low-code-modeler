/**
 * Matrix encoding as defined by Weigold et al., "Encoding patterns for quantum
 * algorithms" (https://doi.org/10.1049/qtc2.12032): a matrix A is represented as the
 * operation U = e^(-iHt), with H = A if A is Hermitian and [[0, A], [A†, 0]] otherwise.
 */
interface EncodingData {
  label?: unknown;
  encodingType?: unknown;
  time?: unknown;
}

const TOLERANCE = 1e-8;

export function isMatrixEncoding(data: EncodingData | undefined): boolean {
  const encoding =
    data?.label === "Encode Value" ? data.encodingType : data?.label;
  return /^matrix( encoding)?$/i.test(String(encoding ?? "").trim());
}

/** Port for the qubits the operation is applied to, new qubits in |0⟩ if it is empty. */
export const matrixRegisterHandle = (nodeId: string) =>
  `quantumHandleStatePreparationInput1${nodeId}`;

/** The time t of the operation, 1 if the field was never set. */
export function timeText(data: EncodingData): string {
  return String(data.time ?? "1").trim();
}

export function timeProblem(data: EncodingData): string | null {
  if (!isMatrixEncoding(data)) return null;
  const text = timeText(data);
  const time = Number(text);
  return text && Number.isFinite(time) && time > 0
    ? null
    : "Time must be a number above 0.";
}

export function timeForBackend(data: EncodingData): number {
  const problem = timeProblem(data);
  if (problem) throw new Error(problem);
  return Number(timeText(data));
}

/** Problem of a flat matrix, null if it is a 2^n x 2^n matrix (n >= 1). */
export function matrixProblem(values: number[]): string | null {
  const dim = Math.round(Math.sqrt(values.length));
  if (dim * dim !== values.length) {
    return `matrix encoding requires a flat square matrix, but got ${values.length} values`;
  }
  if (dim < 2 || (dim & (dim - 1)) !== 0) {
    return `matrix encoding requires a 2^n x 2^n matrix, but got ${dim} x ${dim}`;
  }
  return null;
}

/** Qubits of the operation for a valid matrix: one more if it is not Hermitian. */
export function matrixQubits(values: number[]): number {
  const dim = Math.round(Math.sqrt(values.length));
  // a real matrix is Hermitian if it is symmetric
  const hermitian = values.every(
    (value, i) =>
      Math.abs(value - values[(i % dim) * dim + Math.floor(i / dim)]) <=
      TOLERANCE,
  );
  return Math.log2(dim) + (hermitian ? 0 : 1);
}
