import type { Node } from "reactflow";
import { expect, test } from "vitest";
import { categories } from "./categories";
import { TESTABLE_NODE_REGISTRY } from "@/lib/nodeSpecs";
import { getInputOutputExplanations, getNodeExplanation } from "./text";

const node = (type: string, data: object) =>
  ({ id: "n", type, position: { x: 0, y: 0 }, data }) as Node;

interface PaletteBlock {
  label: string;
  type: string;
  data?: object;
}

const collectBlocks = (content: unknown): PaletteBlock[] =>
  Array.isArray(content)
    ? content
    : Object.values((content ?? {}) as object).flatMap(collectBlocks);

const blocks = Object.values(categories).flatMap((category) =>
  collectBlocks((category as { content: unknown }).content),
);

test("every block in the palette has an explanation", () => {
  expect(blocks.length).toBeGreaterThan(50);
  const missing = blocks
    // templates are inserted as groups, which have their own explanation
    .filter(({ type }) => type !== "Templates")
    .filter(({ label, type, data }) =>
      getNodeExplanation(node(type, { label, ...data })).startsWith("Error"),
    )
    .map(({ label, type }) => `${label} (${type})`);
  expect(missing).toEqual([]);
});

test.each(["Matrix Encoding", "matrix"])(
  "Encode Value explains the selected encoding %s",
  (encodingType) => {
    const text = getNodeExplanation(
      node("statePreparationNode", { label: "Encode Value", encodingType }),
    );
    expect(text).toContain("Encodes a classical value");
    expect(text).toContain("Matrix Encoding: ");
  },
);

test.each([
  ["CNOT", undefined, "If control qubit is in state |1⟩, flips |0⟩ and |1⟩"],
  ["CNOT", "0", "If control qubit is in state |0⟩, flips |0⟩ and |1⟩"],
  ["Toffoli", "00", "If both control qubits are in state |0⟩, flips"],
  [
    "Toffoli",
    "01",
    "If the control qubits are in the states |0⟩ and |1⟩ (in this order), flips",
  ],
])("%s with control value %s is explained", (label, controlValue, start) => {
  expect(
    getNodeExplanation(node("gateNode", { label, controlValue })),
  ).toContain(start);
});

test.each(TESTABLE_NODE_REGISTRY.map((spec) => [spec.label, spec] as const))(
  "the input and output of %s are explained",
  (_, { nodeType, defaultData, inputs }) => {
    const { input, output } = getInputOutputExplanations(
      node(nodeType, defaultData),
    );
    expect(output).toBeTruthy();
    // only blocks with input ports have an input
    expect(Boolean(input)).toBe(inputs.length > 0);
  },
);
