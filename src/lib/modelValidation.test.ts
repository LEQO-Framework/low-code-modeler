import { describe, expect, test } from "vitest";
import { validateModelStructure } from "./modelValidation";

const errorsOf = (type: string, data: Record<string, unknown>) =>
  validateModelStructure({ nodes: [{ id: "node", type, data }], edges: [] })
    .errors.map((e) => e.description)
    .join("\n");

describe("gate angles", () => {
  test.each([
    ["RX(θ)", "90"],
    ["RX(θ)", "-pi/2"],
    ["U2(φ,λ)", "0,pi/2"],
  ])("accepts for %s the angle %j", (label, parameter) => {
    expect(errorsOf("gateNode", { label, parameter })).toBe("");
  });

  test.each([
    ["RX(θ)", "pi/", "a numeric value"],
    ["RX(θ)", "1,2", "a numeric value"],
    ["U2(φ,λ)", "0", "2 comma-separated angle(s)"],
    ["U2(φ,λ)", "0,", "2 comma-separated angle(s)"],
  ])("rejects for %s the angle %j", (label, parameter, expected) => {
    expect(errorsOf("gateNode", { label, parameter })).toContain(
      `must be ${expected}, but is "${parameter}"`,
    );
  });
});

describe("comparison operator", () => {
  const operatorErrors = (operator: string) =>
    errorsOf("quantumOperatorNode", {
      label: "Quantum Comparison Operator",
      operator,
    });
  const invalid = '"Operator" has the invalid value';

  test('accepts "=" from older models', () => {
    expect(operatorErrors("=")).not.toContain(invalid);
  });

  test("rejects an unknown operator", () => {
    expect(operatorErrors("abc")).toContain(`${invalid} "abc"`);
  });
});

describe("control value", () => {
  test("accepts one digit per control", () => {
    expect(errorsOf("gateNode", { label: "Toffoli", controlValue: "01" })).toBe(
      "",
    );
  });

  test("rejects a wrong number of digits", () => {
    expect(
      errorsOf("gateNode", { label: "Toffoli", controlValue: "0" }),
    ).toContain('"Control Value" has the invalid value "0"');
  });
});
