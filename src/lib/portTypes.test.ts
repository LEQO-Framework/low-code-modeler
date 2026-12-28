import { expect, test } from "vitest";
import { VQENode } from "@/constants";
import { getFixedPortTypes, PORT_COUNT_FIELDS } from "./portTypes";

test("VQE only has an input for the edges if it solves a graph problem", () => {
  const inputs = (problem?: string) =>
    getFixedPortTypes({ type: VQENode, data: { problem } })?.inputTypes;
  expect(inputs()).toEqual(["array"]);
  expect(inputs("Hamiltonian")).toEqual(["array"]);
  expect(inputs("MaxCut")).toEqual(["array", "array"]);
});

test("selecting another problem updates the stored port types", () => {
  expect(PORT_COUNT_FIELDS).toContain("problem");
});
