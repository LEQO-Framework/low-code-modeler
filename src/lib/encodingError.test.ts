import { describe, expect, test } from "vitest";
import {
  maxErrorField,
  maxErrorForBackend,
  maxErrorHint,
  maxErrorProblem,
  maxErrorText,
  numbersOf,
} from "./encodingError";

const BASIS = { label: "Basis Encoding" };
const AMPLITUDE = { label: "Amplitude Encoding" };

test.each([
  [BASIS, "maxError"],
  [{ label: "Encode Value", encodingType: "basis" }, "maxError"],
  [AMPLITUDE, "maxProbabilityError"],
  [{ label: "Schmidt Decomposition" }, "maxProbabilityError"],
  [
    { label: "Encode Value", encodingType: "Amplitude Encoding" },
    "maxProbabilityError",
  ],
  [{ label: "Angle Encoding" }, null],
  [{ label: "Encode Value" }, null],
])("maxErrorField of %j is %s", (data, field) => {
  expect(maxErrorField(data)).toBe(field);
});

describe("maxErrorText", () => {
  test("reads the decimal places of older basis encoding blocks", () => {
    expect(maxErrorText({ ...BASIS, decimalPrecision: 2 })).toBe("0.005");
  });

  test("keeps an emptied field empty", () => {
    expect(maxErrorText({ ...BASIS, maxError: "", decimalPrecision: 2 })).toBe(
      "",
    );
  });

  test("does not reuse the value of another encoding", () => {
    expect(maxErrorText({ ...AMPLITUDE, maxError: "0.1" })).toBe("");
  });
});

describe("maxErrorProblem", () => {
  test.each(["", "0.005", "1"])("accepts %j for basis encoding", (maxError) => {
    expect(maxErrorProblem({ ...BASIS, maxError })).toBeNull();
  });

  test.each(["0", "-1", "1.1", "abc"])(
    "rejects %j for basis encoding",
    (maxError) => {
      expect(maxErrorProblem({ ...BASIS, maxError })).toBe(
        "Max error must be a number above 0 and at most 1.",
      );
    },
  );

  test("accepts 0 for amplitude encoding", () => {
    expect(
      maxErrorProblem({ ...AMPLITUDE, maxProbabilityError: "0" }),
    ).toBeNull();
  });

  test.each(["-0.5", "1.1", "abc"])(
    "rejects %j for amplitude encoding",
    (maxProbabilityError) => {
      expect(maxErrorProblem({ ...AMPLITUDE, maxProbabilityError })).toBe(
        "Max error must be a number between 0 and 1.",
      );
    },
  );
});

describe("maxErrorForBackend", () => {
  test("returns the value as a number", () => {
    expect(maxErrorForBackend({ ...BASIS, maxError: "0.01" })).toBe(0.01);
  });

  test("returns null if there is no value", () => {
    expect(maxErrorForBackend(BASIS)).toBeNull();
  });

  test("throws for an invalid value", () => {
    expect(() => maxErrorForBackend({ ...BASIS, maxError: "2" })).toThrow(
      "Max error must be",
    );
  });
});

test.each([
  ["5", [5]],
  ["[0.5, 1]", [0.5, 1]],
  ["[1,0],[0,1]", [1, 0, 0, 1]],
  ["", []],
  ["1,abc", []],
])("numbersOf(%j) is %j", (text, numbers) => {
  expect(numbersOf(text)).toEqual(numbers);
});

test.each([
  [{ ...AMPLITUDE, maxProbabilityError: "0" }, [], "Exact"],
  [
    { ...AMPLITUDE, maxProbabilityError: "0.05" },
    [],
    "Measured probabilities are off by at most 0.05",
  ],
  [BASIS, [1, 2], "Whole numbers are encoded exactly"],
  [BASIS, [], "Default: keeps the decimal places you entered"],
  [
    BASIS,
    [0.5, 0.25],
    "Default: keeps the decimal places you entered (7 binary places per number)",
  ],
  [{ ...BASIS, maxError: "0.5" }, [0.5], "Rounded to whole numbers"],
  [{ ...BASIS, maxError: "0.25" }, [0.5], "1 binary place per number"],
  [
    { ...BASIS, maxError: "0.005" },
    [0.5],
    "≈ 2 decimal places, 7 binary places per number",
  ],
])("maxErrorHint of %j for the inputs %j", (data, inputs, hint) => {
  expect(maxErrorHint(data, inputs)).toBe(hint);
});
