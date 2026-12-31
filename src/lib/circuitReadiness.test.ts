import { expect, test } from "vitest";
import type { Edge, Node } from "reactflow";
import * as consts from "@/constants";
import { circuitBlockedReason } from "./circuitReadiness";

const reason = (
  type: string,
  data: object = {},
  handles: string[] = [],
  value: unknown = "",
) => {
  const node = { id: "n", type, position: { x: 0, y: 0 }, data } as Node;
  const source = {
    id: "s",
    type: consts.DataTypeNode,
    position: { x: 0, y: 0 },
    data: { label: "Array", value },
  } as Node;
  const edges = handles.map(
    (h) => ({ id: h, source: "s", target: "n", targetHandle: `${h}n` }) as Edge,
  );
  return circuitBlockedReason(node, [node, source], edges);
};

const VALUE = "classicalHandleStatePreparationInput0";

test("blocks without the inputs that decide their gates cannot be opened", () => {
  for (const type of [
    consts.QFTNode,
    consts.InverseQFTNode,
    consts.GroverDiffuserNode,
  ]) {
    expect(reason(type)).toContain("Connect the register");
  }
  expect(reason(consts.GroverDiffuserNode, {}, ["quantumHandleInput0"])).toBe(
    null,
  );
  expect(reason(consts.QAOANode)).toContain("edges");
  // gamma and beta are optional
  expect(reason(consts.QAOANode, {}, ["classicalHandleQAOAInput0"])).toBeNull();
  expect(reason(consts.QUBONode)).toContain("QUBO matrix");
  expect(reason(consts.VQENode)).toBeNull();
  expect(reason(consts.VQENode, { problem: "MaxCut" })).toContain("edges");
});

test("an oracle needs numbers to mark", () => {
  const input = ["quantumHandleInput0"];
  const type = consts.UniversalOracleNode;
  expect(reason(type, { targetStates: "" }, input)).toContain("Enter");
  expect(reason(type, { targetStates: "A" }, input)).toContain("numbers");
  expect(reason(type, { targetStates: "0, 3" }, input)).toBeNull();
});

test("operators need one or two inputs", () => {
  const first = "quantumHandleOperationInput0";
  const type = consts.OperatorNode;
  const label = "Quantum Bitwise Operator";
  expect(reason(type, { label, operator: "|" }, [first])).toContain("both");
  expect(reason(type, { label, operator: "~" }, [first])).toBeNull();
  expect(
    reason(type, { label: "Quantum Min & Max Operator" }, [first]),
  ).toBeNull();
});

test("states need a valid size", () => {
  const type = consts.StatePreparationNode;
  const state = (quantumStateName: string, size = "") =>
    reason(type, { label: "Prepare State", quantumStateName, size });
  expect(state("Bell State φ+")).toBeNull();
  expect(state("Uniform Superposition")).toContain("size");
  expect(state("Uniform Superposition", "2")).toBeNull();
  expect(state("GHZ", "2")).toContain("at least 3");
  expect(state("Custom State", "2")).toContain("implementation");
});

test("encodings need a value", () => {
  const type = consts.StatePreparationNode;
  const label = "Matrix Encoding";
  expect(reason(type, { label: "Angle Encoding" })).toContain("value");
  expect(reason(type, { label: "Angle Encoding" }, [VALUE])).toContain(
    "Array block",
  );
  expect(reason(type, { label: "Angle Encoding" }, [VALUE], "1,2")).toBeNull();
  expect(reason(type, { label }, [VALUE], "1,2,3")).toContain("square");
  expect(reason(type, { label }, [VALUE], "2,1,1,3")).toBeNull();
});

test("custom blocks need OpenQASM code", () => {
  const type = consts.AlgorithmNode;
  expect(reason(type)).toContain("OpenQASM");
  expect(reason(type, { implementation: "import numpy" })).toContain("Python");
  expect(reason(type, { implementation: "OPENQASM 3.0;" })).toBeNull();
});

test("a multi-controlled gate with one target has no smaller circuit", () => {
  const type = consts.MCMTGateNode;
  const gate = (numControls: number, numTargets: number, baseGate = "z") =>
    reason(type, { numControls, numTargets, baseGate });
  expect(gate(3, 1)).toContain("single gate");
  expect(gate(2, 1, "x")).toBeNull();
  expect(gate(3, 2)).toBeNull();
});

test("a multi-controlled gate needs controls and targets", () => {
  expect(reason(consts.MCMTGateNode, { numControls: 0 })).toContain("controls");
});

test("a function checker needs qubits and a valid mask", () => {
  const type = consts.DeutschJozsaNode;
  expect(reason(type)).toBeNull();
  expect(reason(type, { numQubits: 0 })).toContain("number of qubits");
  expect(reason(type, { numQubits: 2, balancedMask: 9 })).toContain("Mask");
  expect(
    reason(type, { numQubits: 2, balancedMask: 9, oracleType: "constant" }),
  ).toBeNull();
});

test("blocks without an own rule can be opened", () => {
  expect(reason(consts.GateNode)).toBeNull();
});
