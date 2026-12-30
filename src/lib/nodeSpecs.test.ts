import { expect, test } from "vitest";
import { buildCanvasFlow } from "@/components/modals/testingModal";
import { validateModelStructure } from "./modelValidation";
import {
  checkSchmidtStateVector,
  encodingKind,
  findNodeSpec,
  normalizeOperator,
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

test("normalizeOperator replaces the old comparison operator", () => {
  expect(normalizeOperator("=")).toBe("==");
  expect(normalizeOperator("<=")).toBe("<=");
});
