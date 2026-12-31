import { describe, expect, it } from "vitest";
import {
  TESTABLE_NODE_REGISTRY,
  QUANTUM_OPERATORS,
  availableOperators,
  operatorWithoutGuarantee,
} from "./nodeSpecs";

const ARITHMETIC = "Quantum Arithmetic Operator";
const values = (label: string, only: boolean, selected?: string) =>
  availableOperators(label, only, selected).map((o) => o.value);

describe("completionGuaranteed per operator", () => {
  it("offers only the implemented operators when completion is guaranteed", () => {
    expect(values(ARITHMETIC, true)).toEqual(["+", "-"]);
    expect(values("Quantum Bitwise Operator", true)).toEqual([
      "|",
      "&",
      "~",
      "^",
    ]);
    expect(values("Quantum Comparison Operator", true)).toEqual([]);
    expect(values("Quantum Min & Max Operator", true)).toEqual([]);
  });

  it("offers all operators otherwise", () => {
    expect(values(ARITHMETIC, false)).toEqual(["+", "-", "/", "*", "**"]);
  });

  it("keeps the selected operator visible and marks it", () => {
    expect(availableOperators(ARITHMETIC, true, "*").pop()?.label).toBe(
      "* (not guaranteed)",
    );
    // older models store "=" for "=="
    expect(values("Quantum Comparison Operator", true, "=")).toEqual(["=="]);
  });

  it("finds a selected operator without a guarantee", () => {
    const node = (operator: string) => ({
      data: { label: ARITHMETIC, operator },
    });
    expect(operatorWithoutGuarantee(node("*"))?.value).toBe("*");
    expect(operatorWithoutGuarantee(node("+"))).toBeUndefined();
    expect(operatorWithoutGuarantee(undefined)).toBeUndefined();
  });

  it("lists the same operators as the block specifications", () => {
    Object.entries(QUANTUM_OPERATORS).forEach(([label, operators]) => {
      const spec = TESTABLE_NODE_REGISTRY.find((s) => s.label === label);
      const allowed = spec?.options.find((o) => o.key === "operator")?.allowed;
      expect(operators.map((o) => o.value).sort()).toEqual(
        [...(allowed ?? [])].map(String).sort(),
      );
    });
  });
});
