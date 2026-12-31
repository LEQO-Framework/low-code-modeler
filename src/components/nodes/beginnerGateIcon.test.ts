import { describe, expect, it } from "vitest";
import {
  AXES,
  gateAngles,
  hasBeginnerGateIcon,
  rotationArrows,
  turn,
} from "./beginnerGateIcon";

describe("rotationArrows", () => {
  it.each([
    ["90", "degree", ["+"]],
    ["-90", "degree", ["−"]],
    ["-pi/2", "radian", ["−"]],
    ["pi", undefined, ["+"]],
    ["0", "degree", ["+", "−"]],
    ["", "degree", ["+", "−"]],
    ["abc", "radian", ["+", "−"]],
  ])("%s %s", (parameter, parameterType, arrows) => {
    expect(
      rotationArrows({ label: "RX(θ)", parameter, parameterType }),
    ).toEqual(arrows);
  });
});

describe("gateAngles", () => {
  it("converts degrees", () => {
    expect(
      gateAngles({ label: "P(λ)", parameter: "180", parameterType: "degree" }),
    ).toEqual([Math.PI]);
  });

  it.each([
    ["Z", 180],
    ["S", 90],
    ["SDG", -90],
    ["T", 45],
    ["TDG", -45],
  ])("knows the phase of %s", (label, degrees) => {
    // the stored parameter of these gates has no meaning
    const [angle] = gateAngles({ label, parameter: "0" });
    expect(angle).toBeCloseTo((degrees * Math.PI) / 180);
    expect(hasBeginnerGateIcon(label)).toBe(true);
  });

  it("reads the angles of U gates in radians", () => {
    expect(
      gateAngles({
        label: "U3(θ,φ,λ)",
        parameter: "pi,0",
        parameterType: "degree",
      }),
    ).toEqual([Math.PI, 0, null]);
  });
});

it("has a picture for the gates with angles", () => {
  for (const label of [
    "I",
    "X",
    "Y",
    "H",
    "RX(θ)",
    "P(λ)",
    "U1(λ)",
    "U2(φ,λ)",
    "U3(θ,φ,λ)",
  ])
    expect(hasBeginnerGateIcon(label)).toBe(true);
  expect(hasBeginnerGateIcon("SX")).toBe(false);
});

describe("the arrows show the real direction", () => {
  type Vector = [number, number, number];
  type Complex = [number, number];
  const times = ([a, b]: Complex, [c, d]: Complex): Complex => [
    a * c - b * d,
    a * d + b * c,
  ];
  const plus = ([a, b]: Complex, [c, d]: Complex): Complex => [a + c, b + d];

  /** Bloch vector of a state after RX, RY or RZ, calculated with the matrix of the gate. */
  const rotate = (axis: string, angle: number, [x, y, z]: Vector): Vector => {
    const [c, s] = [Math.cos(angle / 2), Math.sin(angle / 2)];
    const matrix: Record<string, Complex[]> = {
      X: [
        [c, 0],
        [0, -s],
        [0, -s],
        [c, 0],
      ],
      Y: [
        [c, 0],
        [-s, 0],
        [s, 0],
        [c, 0],
      ],
      Z: [
        [c, -s],
        [0, 0],
        [0, 0],
        [c, s],
      ],
    };
    const [m00, m01, m10, m11] = matrix[axis];
    const polar = Math.acos(z) / 2;
    const phase = Math.atan2(y, x);
    const zero: Complex = [Math.cos(polar), 0];
    const one: Complex = [
      Math.sin(polar) * Math.cos(phase),
      Math.sin(polar) * Math.sin(phase),
    ];
    const a = plus(times(m00, zero), times(m01, one));
    const b = plus(times(m10, zero), times(m11, one));
    const [re, im] = times([a[0], -a[1]], b);
    return [2 * re, 2 * im, a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2];
  };

  const { X, Y, Z } = AXES;
  const onScreen = ([x, y, z]: Vector) =>
    [0, 1].map((i) => x * X.tip[i] + y * Y.tip[i] + z * Z.tip[i]);
  // the direction to the viewer is the one that has no extent on the screen
  const viewer: Vector = [1, -X.tip[0] / Y.tip[0], -X.tip[1] / Z.tip[1]];

  it("moves the states as in the definition of the gates", () => {
    const close = (v: Vector) => v.map((n) => Math.round(n * 1e6) / 1e6 + 0);
    expect(close(rotate("X", Math.PI / 2, [0, 0, 1]))).toEqual([0, -1, 0]);
    expect(close(rotate("Y", Math.PI / 2, [0, 0, 1]))).toEqual([1, 0, 0]);
    expect(close(rotate("Z", Math.PI / 2, [1, 0, 0]))).toEqual([0, 1, 0]);
  });

  it.each([
    ["X", "+"],
    ["X", "−"],
    ["Y", "+"],
    ["Y", "−"],
    ["Z", "+"],
    ["Z", "−"],
  ] as const)("R%s %s", (axis, sign) => {
    // the point of the turn that is closest to the viewer
    const near = viewer.map((v, i) => ("XYZ"[i] === axis ? 0 : v)) as Vector;
    const length = Math.hypot(...near);
    const start = near.map((v) => v / length) as Vector;
    const from = onScreen(start);
    const to = onScreen(rotate(axis, sign === "+" ? 0.05 : -0.05, start));
    const real = [to[0] - from[0], to[1] - from[1]];

    const points = turn(axis, sign);
    const drawn = [
      points[13][0] - points[11][0],
      points[13][1] - points[11][1],
    ];
    const cosine =
      (real[0] * drawn[0] + real[1] * drawn[1]) /
      (Math.hypot(...real) * Math.hypot(...drawn));
    expect(cosine).toBeGreaterThan(0.75);
  });
});
