import { describe, expect, test } from "vitest";
import {
  countCouplings,
  parseQubo,
  profileAlgorithms,
  quboError,
  quboHandle,
  quboText,
  selectableAlgorithms,
  selectsQpu,
} from "./qubo";

const MATRIX = [
  [-1, 2],
  [0, -1],
];

test.each([
  "[[-1, 2], [0, -1]]",
  "[-1,2],[0,-1]",
  "[ [-1, 2],\n  [0, -1] ]",
  "[[-1.  2.]\n [ 0. -1.]]",
  "-1, 2\n0, -1",
  "  -1 2\r\n\n 0 -1 \n",
  "-1\t2\n0\t-1",
])("parses %j", (text) => {
  expect(quboError(text)).toBeNull();
  expect(parseQubo(text)).toEqual(MATRIX);
});

test("parses decimals and exponents", () => {
  expect(parseQubo("0 .5 0\n0 1e-3 -2.5\n0 0 0")).toEqual([
    [0, 0.5, 0],
    [0, 0.001, -2.5],
    [0, 0, 0],
  ]);
});

test.each([
  ["", "The QUBO matrix is empty."],
  [" \n ", "The QUBO matrix is empty."],
  ["[[-1, 2], [0, -1]", "The brackets of the QUBO matrix are not valid."],
  ["[[-1, 2], 0, -1]", "The brackets of the QUBO matrix are not valid."],
  ["[[[-1, 2], [0, -1]]]", "The brackets of the QUBO matrix are not valid."],
  ["[]", "Row 1 of the QUBO matrix has an empty entry."],
  ["-1, 2\n0,, -1", "Row 2 of the QUBO matrix has an empty entry."],
  ["-1, 2,\n0, -1", "Row 1 of the QUBO matrix has an empty entry."],
  ["-1, 2\n0, a", "'a' in row 2 of the QUBO matrix is not a finite number."],
  ["-1, 1e999\n0, -1", "'1e999' in row 1 of the QUBO matrix is not a finite"],
  [
    "-1, 2, 0\n0, -1",
    "The QUBO matrix must be square, but it has 2 row(s) and row 1 has 3 number(s).",
  ],
  ["-1, 2, 0, -1", "it has 1 row(s) and row 1 has 4 number(s)."],
  ["[[5]]", "The QUBO needs at least 2 variables."],
  ["1 0\n0 1", "The QUBO needs at least one coupling"],
  ["1 2\n-2 1", "The QUBO needs at least one coupling"],
])("rejects %j", (text, message) => {
  expect(quboError(text)).toContain(message);
});

test("counts each pair of variables once", () => {
  expect(countCouplings(parseQubo("1 2 0\n3 1 0\n4 0 1"))).toBe(2);
  expect(countCouplings(parseQubo("0 1 2\n0 0 3\n0 -3 0"))).toBe(2);
});

test("reads the matrix from the connected array", () => {
  const edge = { source: "a", target: "q", targetHandle: quboHandle("q") };
  const array = (value?: unknown) => [{ id: "a", data: { value } }];
  expect(quboText("q", array("[-1,2],[0,-1]"), [])).toBeNull();
  expect(quboText("q", array("[-1,2],[0,-1]"), [edge])).toBe("[-1,2],[0,-1]");
  expect(quboText("q", array(MATRIX), [edge])).toBe("[[-1,2],[0,-1]]");
  expect(quboText("q", array(), [edge])).toBe("");
});

describe("algorithms of the domain profile", () => {
  const algorithmsOf = (mapping?: string[][], domainProfile = "Logistics") =>
    profileAlgorithms({
      domainProfile,
      allDomainProfiles: [
        {
          name: "Logistics",
          domainBlocks: {
            dataTypes: { content: [{ label: "Vehicle" }] },
            "Quantum Operators": { content: [{ label: "Route", mapping }] },
          },
        },
      ],
    });

  test.each([
    [
      [
        ["QUBO", "QAOA"],
        ["QUBO", "VQE"],
      ],
      ["QAOA", "VQE"],
    ],
    [[["QUBO", "VQE"]], ["VQE"]],
    [[["VQE Ansatz"]], ["VQE"]],
    [[["QAE"]], []],
    [[[]], []],
    [undefined, []],
  ])("finds in the mapping %j the algorithms %j", (mapping, algorithms) => {
    expect(algorithmsOf(mapping)).toEqual(algorithms);
  });

  test("allows all algorithms without a profile", () => {
    expect(algorithmsOf([["VQE"]], "standard")).toEqual(["QAOA", "VQE"]);
  });

  test("selects from all algorithms if the profile has none", () => {
    expect(selectableAlgorithms([])).toEqual(["QAOA", "VQE"]);
    expect(selectableAlgorithms(["VQE"])).toEqual(["VQE"]);
  });
});

test.each([
  ["qubo", { runOn: "quantum_computer" }, true],
  ["qubo", { runOn: "quantum_computer", algorithm: "automatic" }, true],
  ["qubo", { runOn: "quantum_computer", algorithm: "VQE" }, false],
  ["qubo", {}, false],
  ["vqe", { runOn: "quantum_computer" }, false],
])("selectsQpu of %s with %j is %j", (type, data, expected) => {
  expect(
    selectsQpu([
      { type: "dataTypeNode", data: {} },
      { type, data },
    ]),
  ).toBe(expected);
});
