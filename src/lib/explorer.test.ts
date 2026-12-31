import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import type { Edge, Node } from "reactflow";
import * as consts from "../constants";
import * as exampleModels from "../constants/exampleModels";
import { categories } from "../components/panels/categories";
import {
  STARTER_BLOCKS,
  beginnerIcon,
  beginnerName,
  firstCircuitProgress,
  modelFingerprint,
  simpleExplanation,
  simpleNodeText,
} from "./explorer";

const node = (id: string, type: string, label = "") =>
  ({ id, type, position: { x: 0, y: 0 }, data: { label } }) as Node;
const edge = (source: string, target: string) =>
  ({ id: `${source}-${target}`, source, target }) as Edge;

const paletteBlocks = (
  content: unknown = Object.values(categories).map((c) => c.content),
): { label: string; type: string }[] =>
  Array.isArray(content) && content[0]?.label
    ? content
    : Object.values(content as object).flatMap((entry) => paletteBlocks(entry));

const paletteLabels = JSON.stringify(categories);

test.each(STARTER_BLOCKS)("the starter block %s is in the palette", (label) => {
  expect(paletteLabels).toContain(`"label":${JSON.stringify(label)}`);
  expect(simpleExplanation(label)).not.toBeNull();
});

test("beginners see the names from the canvas", () => {
  expect(beginnerName("Grover Oracle")).toBe("Mark the Target(s)");
  expect(beginnerName("Measurement")).toBe("Readout the Result");
  expect(beginnerName("H")).toBeNull();
  expect(beginnerName("toString")).toBeNull();
});

test("the blocks with a beginner label have a palette picture with it", () => {
  // the containers do not show a label, templates have a preview of their model
  const without = ["If-Then-Else", "Repeat", "Ancilla"];
  for (const { label, type } of paletteBlocks()) {
    if (!beginnerName(label) || type === "Templates") continue;
    if (without.includes(label)) continue;
    const icon = beginnerIcon(label);
    expect(icon, label).not.toBeNull();
    expect(existsSync(`public/${icon}`), `public/${icon}`).toBe(true);
  }
});

test("only changes to the content of a model change its fingerprint", () => {
  const node = {
    id: "a",
    type: "gateNode",
    position: { x: 0, y: 0 },
    data: { label: "H" },
  };
  const original = modelFingerprint([node], []);
  expect(
    modelFingerprint(
      [{ ...node, position: { x: 9, y: 9 }, selected: true }],
      [],
    ),
  ).toBe(original);
  expect(modelFingerprint([{ ...node, data: { label: "X" } }], [])).not.toBe(
    original,
  );
  expect(
    modelFingerprint([node], [{ id: "e", source: "a", target: "b" }]),
  ).not.toBe(original);
});

test.each([
  "Custom Encoding",
  "Custom Quantum Operator",
  "Custom Classical Operator",
])("%s has a simple explanation", (label) => {
  expect(simpleExplanation(label)).not.toBeNull();
});

test("the simple explanation names the values of the controls", () => {
  const cnot = simpleNodeText({ label: "CNOT", controlValue: "0" });
  expect(cnot).toContain("If the control is 0,");
  expect(cnot).toContain("results are always different");
  expect(simpleNodeText({ label: "CY", controlValue: "0" })).toContain(
    "If it is 1, nothing happens",
  );
  expect(simpleNodeText({ label: "CNOT" })).toContain("If the control is 1,");
  expect(simpleNodeText({ label: "CSWAP", controlValue: "0" })).toContain(
    "if the control is 0",
  );
  expect(simpleNodeText({ label: "Toffoli", controlValue: "01" })).toContain(
    "if the first control is 0 and the second control is 1",
  );
  expect(simpleNodeText(undefined)).toBeUndefined();
});

test("only known blocks have a simple explanation", () => {
  expect(simpleExplanation("toString")).toBeNull();
  expect(simpleExplanation(undefined)).toBeNull();
});

test("follows the steps of a first circuit", () => {
  const qubit = node("q", consts.GateNode, consts.qubitLabel);
  const gate = node("h", consts.GateNode, "H");
  const measurement = node("m", consts.MeasurementNode);
  const nothing = {
    isEmpty: false,
    hasQubit: false,
    hasGate: false,
    hasMeasurement: false,
  };

  expect(firstCircuitProgress([], [])).toEqual({ ...nothing, isEmpty: true });
  expect(firstCircuitProgress([qubit, gate, measurement], [])).toEqual({
    ...nothing,
    hasQubit: true,
  });
  expect(
    firstCircuitProgress(
      [qubit, gate, measurement],
      [edge("q", "h"), edge("h", "m")],
    ),
  ).toEqual({
    isEmpty: false,
    hasQubit: true,
    hasGate: true,
    hasMeasurement: true,
  });
});

test.each([
  "hello_quantum",
  "bell_state_phi_plus",
  "grover_building_blocks",
] as const)("the offered example %s completes all steps", (name) => {
  const { nodes, edges } = exampleModels[name] as unknown as {
    nodes: Node[];
    edges: Edge[];
  };
  expect(firstCircuitProgress(nodes, edges)).toEqual({
    isEmpty: false,
    hasQubit: true,
    hasGate: true,
    hasMeasurement: true,
  });
});

test("every block except gates and classical data types has a beginner name", () => {
  const without = new Set<string>([
    consts.GateNode,
    consts.MCMTGateNode,
    consts.DataTypeNode,
  ]);
  const blocks = paletteBlocks().filter(({ type }) => !without.has(type));
  expect(blocks.length).toBeGreaterThan(30);
  expect(
    blocks.map(({ label }) => label).filter((label) => !beginnerName(label)),
  ).toEqual([]);

  const names = blocks.map(({ label }) => beginnerName(label));
  expect(new Set(names).size).toBe(names.length);
});
