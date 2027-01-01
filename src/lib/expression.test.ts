import { describe, expect, it, test } from "vitest";
import { evaluateExpression, expressionVariables } from "./expression";

const scope = { n: 256, chi: 24 };

describe("evaluateExpression", () => {
  test.each([
    ["1 + 2 * 3", 7],
    ["(1 + 2) * 3", 9],
    ["10 - 4 - 3", 3],
    ["7 % 4 / 2", 1.5],
    ["1.5e1 + .5", 15.5],
    // ^ is right-associative and binds stronger than the sign
    ["2 ^ 3 ^ 2", 512],
    ["-2 ^ 2", -4],
    ["2 ^ -1", 0.5],
    ["+3", 3],
  ])("calculates %s", (formula, expected) => {
    expect(evaluateExpression(formula, {})).toBe(expected);
  });

  test.each([
    ["1 < 2", 1],
    ["2 <= 1", 0],
    ["2 > 1", 1],
    ["1 >= 2", 0],
    ["2 == 2", 1],
    ["2 != 2", 0],
    ["1 and 0", 0],
    ["1 && 2", 1],
    ["0 or 3", 1],
    ["0 || 0", 0],
    ["not 0", 1],
    ["!5", 0],
  ])("returns 1 or 0 for %s", (formula, expected) => {
    expect(evaluateExpression(formula, {})).toBe(expected);
  });

  it("evaluates variables, functions and conditions", () => {
    expect(
      evaluateExpression("2 * ceil(log2(n)) + ceil(log2(chi))", scope),
    ).toBe(21);
    expect(evaluateExpression("max(n, chi, 300)", scope)).toBe(300);
    expect(evaluateExpression("n > 100 ? 1 : chi > 1 ? 2 : 3", scope)).toBe(1);
    expect(evaluateExpression("n < 100 ? 1 : chi > 1 ? 2 : 3", scope)).toBe(2);
  });

  it("sums over a range", () => {
    expect(evaluateExpression("sum(k, 1, 4, k ^ 2)", {})).toBe(30);
    expect(evaluateExpression("sum(k, 2, 1, k)", {})).toBe(0);
  });

  it("limits the terms of a sum", () => {
    expect(() => evaluateExpression("sum(k, 1, 10^9, k)", {})).toThrow(
      "more than 100000 terms",
    );
  });

  test.each([
    ["1 $ 2", 'Unexpected character "$"'],
    ["1 +", "Unexpected end"],
    ["(1 + 2", 'Expected ")"'],
    ["1 2", 'Unexpected "2"'],
    ["* 2", 'Unexpected "*"'],
    ["1 ? 2", 'Expected ":"'],
    ["alert(1)", 'Unknown function "alert"'],
    ["constructor(1)", 'Unknown function "constructor"'],
    ["sum(1, 2, 3, 4)", "sum needs"],
    ["y + 1", 'Unknown variable "y"'],
    ["toString", 'Unknown variable "toString"'],
  ])("rejects %s", (formula, message) => {
    expect(() => evaluateExpression(formula, {})).toThrow(message);
  });
});

describe("expressionVariables", () => {
  it("lists every variable once", () => {
    expect(expressionVariables("a + b * -a > 1 ? max(c, 2) : d")).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });

  it("leaves out the variable of a sum only inside the sum", () => {
    expect(expressionVariables("sum(k, 1, n, k * m)")).toEqual(["n", "m"]);
    expect(expressionVariables("sum(k, 1, 2, k) + k")).toEqual(["k"]);
  });
});
