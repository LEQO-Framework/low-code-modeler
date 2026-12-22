// Max error of basis encoding: how far each encoded number may be off.
interface MaxErrorData {
  maxError?: unknown;
  decimalPrecision?: unknown;
}

/**
 * Older models store decimal places instead. Two places mean an error of at most
 * 0.005. An emptied field ("") stays empty.
 */
export function maxErrorText(data: MaxErrorData): string {
  if (data.maxError !== undefined && data.maxError !== null) {
    return String(data.maxError).trim();
  }
  const places = parseInt(String(data.decimalPrecision ?? ""), 10);
  return places >= 0 ? String(Number(`5e-${places + 1}`)) : "";
}

export function maxErrorProblem(data: MaxErrorData): string | null {
  const text = maxErrorText(data);
  if (!text) return null;
  const value = Number(text);
  return value > 0 && value <= 1
    ? null
    : "Max error must be a number above 0 and at most 1.";
}

/** The max error for the backend, null keeps the decimal places of the input. */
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
