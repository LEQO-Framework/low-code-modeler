import { isBasisEncoding } from "./statePreparationGroups";

interface MaxErrorData {
  label?: unknown;
  encodingType?: unknown;
  maxError?: unknown;
  maxProbabilityError?: unknown;
  decimalPrecision?: unknown;
}

/**
 * Where a block stores its max error, null if its encoding has none. It limits the
 * error of each number for basis encoding, but of each probability for amplitude and
 * Schmidt encoding, so switching the encoding type must not reuse the value.
 */
export function maxErrorField(
  data: MaxErrorData,
): "maxError" | "maxProbabilityError" | null {
  if (isBasisEncoding(data)) return "maxError";
  const encoding =
    data.label === "Encode Value" ? data.encodingType : data.label;
  return /amplitude|schmidt/i.test(String(encoding ?? ""))
    ? "maxProbabilityError"
    : null;
}

/**
 * Older basis encoding blocks store decimal places instead. Two places mean an error
 * of at most 0.005. An emptied field ("") stays empty.
 */
export function maxErrorText(data: MaxErrorData): string {
  const field = maxErrorField(data);
  if (!field) return "";
  const value = data[field];
  if (value !== undefined && value !== null) return String(value).trim();
  if (field !== "maxError") return "";
  const places = parseInt(String(data.decimalPrecision ?? ""), 10);
  return places >= 0 ? String(Number(`5e-${places + 1}`)) : "";
}

export function maxErrorProblem(data: MaxErrorData): string | null {
  const text = maxErrorText(data);
  if (!text) return null;
  const value = Number(text);
  if (maxErrorField(data) === "maxProbabilityError") {
    return value >= 0 && value <= 1
      ? null
      : "Max error must be a number between 0 and 1.";
  }
  return value > 0 && value <= 1
    ? null
    : "Max error must be a number above 0 and at most 1.";
}

/** The max error for the backend, null if it is empty or the encoding has none. */
export function maxErrorForBackend(data: MaxErrorData): number | null {
  const problem = maxErrorProblem(data);
  if (problem) throw new Error(problem);
  const text = maxErrorText(data);
  return text ? Number(text) : null;
}

/** Numbers of a Number or Array block, [] if there is no valid value. */
export function numbersOf(value: unknown): number[] {
  const text = String(value ?? "").replace(/[[\]\s]/g, "");
  const numbers = text ? text.split(",").map(Number) : [];
  return numbers.every(Number.isFinite) ? numbers : [];
}

function decimalPlaces(value: number): number {
  const [digits, exponent] = String(value).split("e");
  const places = digits.split(".")[1]?.length ?? 0;
  return Math.max(0, places - Number(exponent ?? 0));
}

const count = (n: number, unit: string) =>
  `${n} ${unit} place${n === 1 ? "" : "s"}`;

/** Explains the precision, with the same number of binary places as the backend. */
export function maxErrorHint(data: MaxErrorData, inputs: number[]): string {
  if (maxErrorField(data) === "maxProbabilityError") {
    const limit = Number(maxErrorText(data));
    return limit > 0
      ? `Measured probabilities are off by at most ${limit}`
      : "Exact";
  }
  if (inputs.length > 0 && inputs.every(Number.isInteger)) {
    return "Whole numbers are encoded exactly";
  }
  const text = maxErrorText(data);
  if (!text) {
    const base = "Default: keeps the decimal places you entered";
    const places = Math.max(0, ...inputs.map(decimalPlaces));
    if (places === 0) return base;
    const binary = Math.ceil(places * Math.log2(10));
    return `${base} (${count(binary, "binary")} per number)`;
  }
  const error = Number(text);
  const binary = Math.max(0, Math.ceil(-Math.log2(error)) - 1);
  if (binary === 0) return "Rounded to whole numbers";
  const decimal = Math.max(0, Math.floor(-Math.log10(2 * error)));
  const perNumber = `${count(binary, "binary")} per number`;
  return decimal === 0
    ? perNumber
    : `≈ ${count(decimal, "decimal")}, ${perNumber}`;
}
