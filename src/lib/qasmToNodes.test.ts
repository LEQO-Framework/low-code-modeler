import { expect, test } from "vitest";
import { gateAngleInRadians } from "./gateAngles";
import { qasmToNodes } from "./qasmToNodes";

test("imported gates keep their angle in radians", () => {
  const { nodes } = qasmToNodes(
    'OPENQASM 3.0;\ninclude "stdgates.inc";\nqubit[1] q;\nrx(pi/2) q[0];',
  );
  const gate = nodes.find((n) => n.data.label === "RX(θ)");
  expect(gate?.data.parameterType).toBe("radian");
  expect(gateAngleInRadians(gate?.data)).toBeCloseTo(Math.PI / 2, 10);
});
