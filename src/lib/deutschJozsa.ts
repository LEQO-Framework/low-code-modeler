// The backend accepts masks from 1 to 2^n - 1.
export function balancedMaskError(
  numQubits: number,
  mask: number,
): string | null {
  if (!Number.isInteger(numQubits) || numQubits < 1) return null;
  const max = 2 ** numQubits - 1;
  if (!Number.isInteger(mask) || mask < 1 || mask > max) {
    return `Mask must be between 1 and ${max} for ${numQubits} qubit${numQubits === 1 ? "" : "s"}, but is ${mask}.`;
  }
  return null;
}
