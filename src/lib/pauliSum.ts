const TERM =
  /([+-]?)[ \t]*((?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)?([ \t]*\*)?[ \t]*((?:[XYZ][0-9]+(?:[ \t]*\*?[ \t]*(?=[XYZ]))?)*)[ \t]*/y;

const COEFFICIENT_LAST =
  /(^|(?<![eE])[+-])([ \t]*)([XYZ][0-9]+(?:[ \t]*\*?[ \t]*[XYZ][0-9]+)*)[ \t]*\*[ \t]*((?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)(?=[ \t]*(?:[+-]|$))/g;

/** Writes "Y1*0.4" as "0.4*Y1", the backend only accepts coefficients at the front. */
export const coefficientsFirst = (text: string): string =>
  text.replace(COEFFICIENT_LAST, "$1$2$4*$3");

/**
 * Parses a Hamiltonian like "0.5*X0X1 - 1.0*Z0 + 0.3" into its terms and their
 * coefficients. Same rules and messages as app/pauli_sum.py in the backend, but
 * coefficients may also be at the end of a term.
 */
export function parsePauliSum(
  text: string,
  numQubits: number,
): Map<string, number> {
  const sum = coefficientsFirst(text).replace(/^[ \t]+|[ \t]+$/g, "");
  if (!sum) throw new Error("The Hamiltonian is empty.");

  const terms = new Map<string, number>();
  let position = 0;
  while (position < sum.length) {
    TERM.lastIndex = position;
    const [match, sign, coefficient, times, paulis] = TERM.exec(sum) ?? [];
    if (
      !(coefficient || paulis) ||
      (times && !(coefficient && paulis)) ||
      (position > 0 && !sign)
    ) {
      throw new Error(
        `Invalid Hamiltonian at '${sum.slice(position)}'. Expected a sum like '0.5*X0X1 - 1.0*Z0 + 0.3'.`,
      );
    }
    position += match.length;

    const value = Number(sign + (coefficient ?? "1"));
    if (!Number.isFinite(value)) {
      throw new Error(`The coefficient in '${match.trim()}' is too large.`);
    }
    const term = sortedTerm(paulis, numQubits);
    terms.set(term, (terms.get(term) ?? 0) + value);
  }

  terms.forEach((value, term) => value === 0 && terms.delete(term));
  if (![...terms.keys()].some(Boolean)) {
    throw new Error("The Hamiltonian needs at least one Pauli term like 'Z0'.");
  }
  return terms;
}

/** Pauli term sorted by qubit, e.g. "Z1*X0" -> "X0Z1". Empty for a constant. */
function sortedTerm(paulis: string, numQubits: number): string {
  const byQubit = new Map<string, string>();
  for (const [, pauli, index] of paulis.matchAll(/([XYZ])([0-9]+)/g)) {
    const qubit = index.replace(/^0+(?=[0-9])/, "");
    if (Number(qubit) >= numQubits) {
      throw new Error(
        `'${pauli}${index}' in the Hamiltonian uses qubit ${qubit}, but there are only ${numQubits} qubits (counted from 0).`,
      );
    }
    if (byQubit.has(qubit)) {
      throw new Error(`Qubit ${qubit} is used twice in '${paulis.trim()}'.`);
    }
    byQubit.set(qubit, pauli);
  }
  return [...byQubit]
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([qubit, pauli]) => pauli + qubit)
    .join("");
}

/** Error message for an invalid Hamiltonian, null if it is valid. */
export function pauliSumError(text: string, numQubits: number): string | null {
  try {
    parsePauliSum(text, numQubits);
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

/** Hint for terms with an odd number of Y, they are always 0 without Rz gates. */
export function oddYHint(text: string, numQubits: number): string | null {
  const term = [...parsePauliSum(text, numQubits).keys()].find(
    (paulis) => (paulis.match(/Y/g)?.length ?? 0) % 2 === 1,
  );
  return term
    ? `The energy of '${term}' is always 0 with this ansatz. Use 'Ry and Rz' for terms with an odd number of Y.`
    : null;
}
