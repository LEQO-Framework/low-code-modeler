import { expect, test } from "vitest";
import {
  checkSchmidtStateVector,
  encodingKind,
  findNodeSpec,
  normalizeOperator,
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

test("normalizeOperator replaces the old comparison operator", () => {
  expect(normalizeOperator("=")).toBe("==");
  expect(normalizeOperator("<=")).toBe("<=");
});
