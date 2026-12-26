import { expect, test } from "vitest";
import { balancedMaskError } from "./deutschJozsa";

test.each([
  [1, 1],
  [3, 1],
  [3, 7],
])("accepts for %i qubits the mask %i", (numQubits, mask) => {
  expect(balancedMaskError(numQubits, mask)).toBeNull();
});

test.each([
  [3, 0],
  [3, 8],
  [3, 1.5],
  [3, NaN],
])("rejects for %i qubits the mask %d", (numQubits, mask) => {
  expect(balancedMaskError(numQubits, mask)).toBe(
    `Mask must be between 1 and 7 for 3 qubits, but is ${mask}.`,
  );
});

test("does not report the mask if the number of qubits is invalid", () => {
  expect(balancedMaskError(0, 5)).toBeNull();
});
