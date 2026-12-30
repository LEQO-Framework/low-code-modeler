import { describe, expect, test } from "vitest";
import {
  convertAngleText,
  evaluateAngle,
  gateAngleInRadians,
} from "./gateAngles";

describe("evaluateAngle", () => {
  test.each([
    ["1.5", 1.5],
    ["pi/2", Math.PI / 2],
    ["π/2", Math.PI / 2],
    ["-3*pi/4", (-3 * Math.PI) / 4],
  ])("evaluates %s", (text, expected) => {
    expect(evaluateAngle(text)).toBeCloseTo(expected, 10);
  });

  test.each(["", undefined, "abc", "pi/", "1/0"])("rejects %j", (text) => {
    expect(evaluateAngle(text)).toBeNull();
  });
});

describe("gateAngleInRadians", () => {
  test("converts degrees to radians", () => {
    const angle = gateAngleInRadians({
      parameter: "180",
      parameterType: "degree",
    });
    expect(angle).toBeCloseTo(Math.PI, 10);
  });

  test("treats a missing unit as radians", () => {
    expect(gateAngleInRadians({ parameter: "pi/2" })).toBeCloseTo(
      Math.PI / 2,
      10,
    );
  });

  test("throws for an invalid parameter", () => {
    expect(() => gateAngleInRadians({ parameter: "abc" })).toThrow(
      'Invalid gate parameter "abc"',
    );
  });
});

describe("convertAngleText", () => {
  test.each([
    ["90", "pi/2"],
    ["-135", "-3*pi/4"],
    ["0", "0"],
  ])("converts %s degrees to %s and back", (degrees, radians) => {
    expect(convertAngleText(degrees, "degree", "radian")).toBe(radians);
    expect(convertAngleText(radians, "radian", "degree")).toBe(degrees);
  });

  test("keeps invalid text unchanged", () => {
    expect(convertAngleText("abc", "degree", "radian")).toBe("abc");
  });
});
