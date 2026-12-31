import { expect, test } from "vitest";
import { oddYHint, parsePauliSum, pauliSumError } from "./pauliSum";

test.each([
  ["0.5*X0X1 - 1.0*Z0 + 0.3", { X0X1: 0.5, Z0: -1, "": 0.3 }],
  ["-Y0", { Y0: -1 }],
  ["2 Z0 Z1", { Z0Z1: 2 }],
  [" 2*Z1*X0 ", { X0Z1: 2 }],
  ["1e-3*Z0+.5Z1", { Z0: 0.001, Z1: 0.5 }],
  ["Z0 + 2*Z0 + 1 - 1", { Z0: 3 }],
  ["Z0Z1 - Y1*0.4 + X0 X1 * 1e-3", { Z0Z1: 1, Y1: -0.4, X0X1: 0.001 }],
])("parses %s", (text, terms) => {
  expect(Object.fromEntries(parsePauliSum(text, 2))).toEqual(terms);
});

test.each([
  ["", "The Hamiltonian is empty."],
  [
    "Z0 X",
    "Invalid Hamiltonian at 'X'. Expected a sum like '0.5*X0X1 - 1.0*Z0 + 0.3'.",
  ],
  ["Z0 0.5", "Invalid Hamiltonian at '0.5'"],
  ["Z0 +", "Invalid Hamiltonian at '+'"],
  ["0.5*", "Invalid Hamiltonian at '0.5*'"],
  ["*Z0", "Invalid Hamiltonian at '*Z0'"],
  ["Y1 0.4", "Invalid Hamiltonian at '0.4'"],
  ["0.5*Z0*2", "Invalid Hamiltonian at '*2'"],
  ["Z0*0.4*Z1", "Invalid Hamiltonian at '*0.4*Z1'"],
  ["1e-Y1*2", "Invalid Hamiltonian at 'e-Y1*2'"],
  ["1e999*Z0", "The coefficient in '1e999*Z0' is too large."],
  [
    "Z7",
    "'Z7' in the Hamiltonian uses qubit 7, but there are only 2 qubits (counted from 0).",
  ],
  ["Z0X0", "Qubit 0 is used twice in 'Z0X0'."],
  ["0.3", "The Hamiltonian needs at least one Pauli term like 'Z0'."],
  ["Z0 - Z0", "The Hamiltonian needs at least one Pauli term like 'Z0'."],
])("rejects %j", (text, message) => {
  expect(pauliSumError(text, 2)).toContain(message);
});

test("only gives a hint for terms with an odd number of Y", () => {
  expect(pauliSumError("Z0", 2)).toBeNull();
  expect(oddYHint("Z0 + Y0Y1", 2)).toBeNull();
  expect(oddYHint("Z0 + X0Y1", 2)).toContain("'X0Y1'");
});
