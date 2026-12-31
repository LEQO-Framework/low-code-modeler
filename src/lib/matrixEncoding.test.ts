import { describe, expect, test } from "vitest";
import { validateModelStructure } from "./modelValidation";
import {
  isMatrixEncoding,
  matrixProblem,
  matrixQubits,
  matrixRegisterHandle,
  timeForBackend,
  timeProblem,
} from "./matrixEncoding";

const MATRIX = { label: "Matrix Encoding", encodingType: "Matrix Encoding" };

test.each([
  [MATRIX, true],
  [{ label: "Encode Value", encodingType: "matrix" }, true],
  [{ label: "Encode Value", encodingType: "Angle Encoding" }, false],
  [{ label: "Prepare State" }, false],
  [undefined, false],
])("isMatrixEncoding(%j) is %s", (data, expected) => {
  expect(isMatrixEncoding(data)).toBe(expected);
});

test("the time is 1 unless it is set", () => {
  expect(timeForBackend(MATRIX)).toBe(1);
  expect(timeForBackend({ ...MATRIX, time: " 0.1 " })).toBe(0.1);
});

test.each(["", "0", "-1", "abc", "Infinity"])("rejects the time %j", (time) => {
  expect(timeProblem({ ...MATRIX, time })).toContain("above 0");
  expect(timeProblem({ label: "Angle Encoding", time })).toBeNull();
});

test.each([
  [[1, 0, 0], "flat square matrix"],
  [[1], "2^n x 2^n"],
  [[1, 0, 0, 0, 1, 0, 0, 0, 1], "2^n x 2^n"],
])("matrixProblem rejects %j", (values, problem) => {
  expect(matrixProblem(values)).toContain(problem);
});

test.each([
  [[2, 1, 1, 3], 1], // Hermitian, but not unitary
  [[1, 2, 0, 3], 2], // not Hermitian
  [[1, 0, 0, 0, 0, 2, 0, 0, 0, 0, 3, 0, 0, 0, 0, 4], 2],
])("%j is accepted and needs %i qubit(s)", (values, qubits) => {
  expect(matrixProblem(values)).toBeNull();
  expect(matrixQubits(values)).toBe(qubits);
});

describe.each([
  ["Matrix Encoding", MATRIX],
  ["Encode Value", { ...MATRIX, label: "Encode Value" }],
])("register of %s", (_, data) => {
  const errors = (value: string, size: string, encodingData: object = data) =>
    validateModelStructure({
      nodes: [
        {
          id: "a",
          type: "dataTypeNode",
          data: { label: "Array", dataType: "Array", value },
        },
        {
          id: "q",
          type: "qubitNode",
          data: { label: "Qubit", size, outputs: [{ identifier: "q", size }] },
        },
        { id: "m", type: "statePreparationNode", data: encodingData },
      ],
      edges: [
        {
          id: "e1",
          source: "a",
          sourceHandle: "classicalHandleDataTypeOutput0a",
          target: "m",
          targetHandle: "classicalHandleStatePreparationInput0m",
        },
        {
          id: "e2",
          source: "q",
          sourceHandle: "quantumHandlequbitNodeOutput0q",
          target: "m",
          targetHandle: matrixRegisterHandle("m"),
        },
      ],
    })
      .errors.map((e) => e.description)
      .join("\n");

  test("accepts a register of the right size", () => {
    expect(errors("2,1,1,3", "1")).toBe("");
    expect(errors("1,2,0,3", "2")).toBe("");
  });

  test("rejects a register of the wrong size", () => {
    expect(errors("1,2,0,3", "1")).toContain("needs a register of 2 qubit(s)");
  });

  test("rejects an invalid time", () => {
    expect(errors("2,1,1,3", "1", { ...data, time: "0" })).toContain("above 0");
  });
});

test("other encodings have no port for a register", () => {
  const { errors } = validateModelStructure({
    nodes: [
      { id: "q", type: "qubitNode", data: { label: "Qubit", size: "1" } },
      {
        id: "m",
        type: "statePreparationNode",
        data: { label: "Encode Value", encodingType: "Angle Encoding" },
      },
    ],
    edges: [
      {
        id: "e",
        source: "q",
        sourceHandle: "quantumHandlequbitNodeOutput0q",
        target: "m",
        targetHandle: matrixRegisterHandle("m"),
      },
    ],
  });
  expect(errors.map((e) => e.description).join()).toContain(
    "non-existent port",
  );
});
