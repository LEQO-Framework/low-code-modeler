import type { Edge, Node } from "reactflow";
import { describe, expect, test } from "vitest";
import { controlValues, expandZeroControls } from "./controlValue";

const gate = (data: Record<string, unknown>): Node => ({
  id: "gate",
  type: "gateNode",
  position: { x: 0, y: 0 },
  data: { inputs: [], outputs: [], ...data },
});

const input = (i: number): Edge => ({
  id: `in${i}`,
  source: `q${i}`,
  sourceHandle: `quantumHandleDynamicOutput0q${i}`,
  target: "gate",
  targetHandle: `quantumHandleGateInput${i}gate`,
});

const output = (i: number): Edge => ({
  id: `out${i}`,
  source: "gate",
  sourceHandle: `quantumHandleGateOutput${i}gate`,
  target: `m${i}`,
  targetHandle: `quantumHandleMeasurementInput0m${i}`,
});

const ports = (edges: Edge[]) =>
  edges.map((e) => `${e.sourceHandle} -> ${e.targetHandle}`);

test.each([
  [{ label: "H" }, []],
  [{ label: "CNOT" }, ["1"]],
  [{ label: "CNOT", controlValue: "0" }, ["0"]],
  [{ label: "CU" }, ["0"]],
  [{ label: "Toffoli", controlValue: "01" }, ["0", "1"]],
  [{ label: "Toffoli", controlValue: "0" }, ["0", "1"]],
])("controlValues of %j are %j", (data, values) => {
  expect(controlValues(data)).toEqual(values);
});

test.each([
  "CNOT",
  "CY",
  "CZ",
  "CH",
  "CP(λ)",
  "CRX(θ)",
  "CRY(θ)",
  "CRZ(θ)",
  "CSWAP",
])("%s can be controlled on 0", (label) => {
  expect(controlValues({ label, controlValue: "0" })).toEqual(["0"]);
});

describe("expandZeroControls", () => {
  test("puts X gates around a control on 0", () => {
    const { nodes, edges } = expandZeroControls(
      [gate({ label: "CNOT", controlValue: "0" })],
      [input(0), input(1), output(0), output(1)],
    );

    expect(nodes.map((n) => [n.id, n.data.label])).toEqual([
      ["gate-x-before-0", "X"],
      ["gate", "CNOT"],
      ["gate-x-after-0", "X"],
    ]);
    expect(ports(edges)).toEqual([
      "quantumHandleDynamicOutput0q0 -> quantumHandleGateInput0gate-x-before-0",
      "quantumHandleDynamicOutput0q1 -> quantumHandleGateInput1gate",
      "quantumHandleGateOutput0gate-x-after-0 -> quantumHandleMeasurementInput0m0",
      "quantumHandleGateOutput1gate -> quantumHandleMeasurementInput0m1",
      "quantumHandleGateOutput0gate-x-before-0 -> quantumHandleGateInput0gate",
      "quantumHandleGateOutput0gate -> quantumHandleGateInput0gate-x-after-0",
    ]);
  });

  test("only expands the controls of a Toffoli gate that are on 0", () => {
    const { nodes } = expandZeroControls(
      [gate({ label: "Toffoli", controlValue: "10" })],
      [],
    );
    expect(nodes.map((n) => n.id)).toEqual([
      "gate-x-before-1",
      "gate",
      "gate-x-after-1",
    ]);
  });

  test("connects the X gates to the right control of a Toffoli gate", () => {
    const { edges } = expandZeroControls(
      [gate({ label: "Toffoli", controlValue: "00" })],
      [input(0), input(1), input(2), output(0), output(1), output(2)],
    );
    expect(ports(edges).toSorted()).toEqual(
      [
        // first control
        "quantumHandleDynamicOutput0q0 -> quantumHandleGateInput0gate-x-before-0",
        "quantumHandleGateOutput0gate-x-before-0 -> quantumHandleGateInput0gate",
        "quantumHandleGateOutput0gate -> quantumHandleGateInput0gate-x-after-0",
        "quantumHandleGateOutput0gate-x-after-0 -> quantumHandleMeasurementInput0m0",
        // second control
        "quantumHandleDynamicOutput0q1 -> quantumHandleGateInput0gate-x-before-1",
        "quantumHandleGateOutput0gate-x-before-1 -> quantumHandleGateInput1gate",
        "quantumHandleGateOutput1gate -> quantumHandleGateInput0gate-x-after-1",
        "quantumHandleGateOutput0gate-x-after-1 -> quantumHandleMeasurementInput0m1",
        // target
        "quantumHandleDynamicOutput0q2 -> quantumHandleGateInput2gate",
        "quantumHandleGateOutput2gate -> quantumHandleMeasurementInput0m2",
      ].toSorted(),
    );
  });

  test("moves the names of the control to the last X gate", () => {
    const control = { identifier: "c", size: "1" };
    const { nodes } = expandZeroControls(
      [
        gate({
          label: "CNOT",
          controlValue: "0",
          inputs: [
            { id: "q0", targetHandle: "quantumHandleGateInput0gate" },
            { id: "q1", targetHandle: "quantumHandleGateInput1gate" },
          ],
          outputs: [control, { identifier: "t", size: "1" }],
        }),
      ],
      [],
    );
    expect(nodes[2].data.outputs).toEqual([control]);
    expect(nodes[2].data.inputs).toEqual([
      { id: "q0", targetHandle: "quantumHandleGateInput0gate-x-after-0" },
    ]);
  });

  test.each([
    { label: "CNOT", controlValue: "1" },
    { label: "CU", controlValue: "0" },
    { label: "CNOT", controlValue: "0", implementation: "OPENQASM 3.0;" },
  ])("does not change %j", (data) => {
    const nodes = [gate(data)];
    const edges = [input(0), output(0)];
    expect(expandZeroControls(nodes, edges)).toEqual({ nodes, edges });
  });
});
