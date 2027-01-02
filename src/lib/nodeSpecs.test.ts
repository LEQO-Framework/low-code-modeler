import { expect, test } from "vitest";
import { buildCanvasFlow } from "@/components/modals/testingModal";
import { categories } from "@/components/panels/categories";
import * as consts from "@/constants";
import { validateModelStructure } from "./modelValidation";
import {
  checkSchmidtStateVector,
  encodingKind,
  findNodeSpec,
  normalizeOperator,
  pluginPorts,
  resolvePool,
} from "./nodeSpecs";

test.each([
  ["Amplitude Encoding", "amplitude"],
  ["Schmidt Decomposition", "schmidt"],
  ["matrix", "matrix"],
  [undefined, ""],
])("encodingKind(%j) is %j", (encodingType, kind) => {
  expect(encodingKind(encodingType)).toBe(kind);
});

test("checkSchmidtStateVector accepts a vector that is not normalized", () => {
  expect(checkSchmidtStateVector([1, 0, 0, 1])).toBeNull();
});

test.each([
  [[1, 0, 1], "2^n amplitudes"],
  [[0, 0, 0, 0], "not zero"],
])("checkSchmidtStateVector rejects %j", (values, problem) => {
  expect(checkSchmidtStateVector(values)).toContain(problem);
});

test("the quantum clustering variants have the names QHAna expects", () => {
  const spec = findNodeSpec({
    type: "pluginNode",
    data: { label: "Quantum Clustering" },
  });
  expect(spec?.options.find((o) => o.key === "variant")?.values).toEqual([
    "negative_rotation",
    "destructive_interference",
    "positive_correlation",
    "state_preparation",
  ]);
});

test.each([
  [
    "Quantum",
    "k-means",
    ["entityPointsUrl", "numberOfClusters", "tolerance", "maxIterations"],
  ],
  [
    "Classical",
    "k-means",
    [
      "entityPointsUrl",
      "numberOfClusters",
      "relativeResidual",
      "maxIterations",
    ],
  ],
  [
    "Classical",
    "k-medoids",
    ["entityPointsUrl", "numberOfClusters", "maxIterations"],
  ],
  [
    "Classical",
    "optics",
    [
      "entityPointsUrl",
      "minClusterSize",
      "leafSize",
      "minSteepness",
      "minSamples",
      "maxDistance",
      "epsilon",
    ],
  ],
])(
  "%s Clustering (%s) has the ports of the block and a valid test model",
  (kind, clusteringAlgorithm, ports) => {
    const label = `${kind} Clustering`;
    const spec = findNodeSpec({
      type: "pluginNode",
      data: { label, pluginName: label, clusteringAlgorithm },
    })!;
    expect(spec.inputs.map((i) => i.key)).toEqual(ports);

    const optionValues = Object.fromEntries(
      spec.options.map((o) => [o.key, o.values[0]]),
    );
    const inputValues = Object.fromEntries(
      spec.inputs.map((i) => [i.key, resolvePool(i.dataTypeKey, {})[0]]),
    );
    const { flowObj, nodes } = buildCanvasFlow(
      spec,
      { name: "test", optionValues, inputValues, descriptionLines: [] },
      { x: 0, y: 0 },
    );
    expect(nodes.at(-1)?.data).toMatchObject({ label, clusteringAlgorithm });
    expect(validateModelStructure(flowObj).errors).toEqual([]);
  },
);

const paletteEntries = (content: any): any[] =>
  Array.isArray(content)
    ? content
    : Object.values(content ?? {}).flatMap(paletteEntries);
const mlBlocks: string[] = Object.values(categories)
  .flatMap((category) => paletteEntries(category.content))
  .filter((entry) => entry.type === consts.PluginNode)
  .map((entry) => entry.label);

test("the palette has eleven machine learning blocks", () => {
  expect(mlBlocks).toHaveLength(11);
});

test.each(mlBlocks)("%s has ports with unique names", (label) => {
  const { dataInputs, dataOutputs } = pluginPorts(label);
  const names = dataInputs.map((input: any) => input.parameter);
  expect(names).not.toEqual([]);
  expect(names).toEqual([...new Set(names.map((n: string) => n.trim()))]);
  expect(dataOutputs).not.toEqual([]);
});

test("the ports of k-means are the same after switching the algorithm", () => {
  expect(pluginPorts("Classical Clustering", "k-means")).toEqual(
    pluginPorts("Classical Clustering"),
  );
});

test.each([
  ["Quantum Clustering", "k-means", ["Cluster Labels", "Visualization"]],
  ["Classical Clustering", "k-means", ["Cluster Labels", "Visualization"]],
  ["Classical Clustering", "k-medoids", ["Cluster Labels"]],
  ["Classical Clustering", "optics", ["Cluster Labels"]],
])("the outputs of %s (%s) are %j", (label, algorithm, outputs) => {
  const { dataOutputs } = pluginPorts(label, algorithm);
  expect(dataOutputs.map((output: any) => output.name)).toEqual(outputs);
});

test("normalizeOperator replaces the old comparison operator", () => {
  expect(normalizeOperator("=")).toBe("==");
  expect(normalizeOperator("<=")).toBe("<=");
});
