import { describe, expect, it, test } from "vitest";
import {
  type ComputedValuesDefinition,
  computeValues,
  formatComputedText,
  validateComputedValues,
} from "./computedValues";

const node = (id: string, label: string, propertyValues = {}) => ({
  id,
  data: { label, propertyValues },
});
// two images and the bond dimension -> tensorization -> sampler
const nodes = [
  node("i1", "Image", { size: "128" }),
  node("i2", "Image", { size: "256" }),
  node("chi", "Bond Dimension", { Value: "24" }),
  node("t", "Tensorization"),
  node("s", "MPS Sampler", { shots: "1,5" }),
  node("other", "Image", { size: "4096" }),
];
const edges = [
  { source: "i1", target: "t" },
  { source: "i2", target: "t" },
  { source: "chi", target: "t" },
  { source: "t", target: "s" },
  // a loop must not hang the evaluation
  { source: "s", target: "t" },
];
const compute = (definition: Partial<ComputedValuesDefinition>) =>
  computeValues({ inputs: {}, values: [], ...definition }, "s", nodes, edges);

describe("formatComputedText", () => {
  it("inserts values, rounded to the given digits", () => {
    const values = { a: 65536, b: 1.23456 };
    expect(formatComputedText("{a} {b} {b:1}", values)).toBe(
      "65,536 1.235 1.2",
    );
  });

  it("keeps unknown names", () => {
    expect(formatComputedText("{x}", {})).toBe("{x}");
  });
});

describe("computeValues", () => {
  it("computes values from upstream blocks, in order", () => {
    const result = compute({
      title: "Resources",
      inputs: {
        n: { block: "Image", property: "size", aggregate: "max" },
        chi: { block: "Bond Dimension", property: "Value" },
      },
      values: [
        { name: "bits", expression: "ceil(log2(n))" },
        { name: "qubits", expression: "2 * bits + ceil(log2(chi))" },
      ],
      display: ["Qubits: **{qubits}**"],
      warnings: [
        { when: "qubits > 20", message: "needs {qubits} qubits" },
        { when: "qubits > 54", message: "too many" },
      ],
    });
    expect(result).toEqual({
      title: "Resources",
      missing: [],
      values: { n: 256, chi: 24, bits: 8, qubits: 21 },
      lines: ["Qubits: **21**"],
      warnings: ["needs 21 qubits"],
      errors: [],
    });
  });

  test.each([
    ["min", 128],
    ["max", 256],
    ["sum", 384],
    [undefined, 128],
  ] as const)("combines connected blocks with %s", (aggregate, expected) => {
    const { values } = compute({
      inputs: { n: { block: "Image", property: "size", aggregate } },
    });
    expect(values.n).toBe(expected);
  });

  it("reads the block itself, also with a decimal comma", () => {
    const { values } = compute({
      inputs: { shots: { block: "self", property: "shots" } },
    });
    expect(values.shots).toBe(1.5);
  });

  it("computes nothing while inputs are missing", () => {
    const result = compute({
      inputs: {
        a: { block: "Image", property: "unknown" },
        b: { block: "Not connected", property: "size" },
      },
      values: [{ name: "x", expression: "a" }],
    });
    expect(result.missing).toEqual(["a", "b"]);
    expect(result.values).toEqual({});
  });

  it("reports errors in formulas", () => {
    expect(
      compute({ values: [{ name: "x", expression: "y" }], display: ["{x}"] }),
    ).toMatchObject({
      errors: ['value "x": Unknown variable "y"'],
      lines: [],
    });
    expect(
      compute({ warnings: [{ when: "1 +", message: "" }] }).errors,
    ).toEqual(['warning "1 +": Unexpected end']);
  });
});

describe("validateComputedValues", () => {
  it("accepts a valid definition", () => {
    expect(
      validateComputedValues({
        inputs: { n: { block: "Image", property: "size" } },
        values: [{ name: "x", expression: "n * 2" }],
        warnings: [{ when: "x > n", message: "" }],
      }),
    ).toEqual([]);
  });

  it("requires an object", () => {
    expect(validateComputedValues(null)).toHaveLength(1);
    expect(validateComputedValues("x")).toHaveLength(1);
  });

  it("lists all problems", () => {
    expect(
      validateComputedValues({
        inputs: { n: { block: "Image" } },
        values: [{ expression: "n" }, { name: "x", expression: "later + 1" }],
        warnings: [{ when: "x >" }],
      }),
    ).toEqual([
      'input "n" needs a block and a property',
      "a value has no name",
      'value "x": unknown later',
      'warning "x >": Unexpected end',
    ]);
  });
});
