import { expect, it } from "vitest";
import { degreesText } from "../nodes/beginnerGateIcon";
import { phasesOf } from "./phaseGuide";

it("shows the phases in the order in which they are applied", () => {
  const phases = (label: string, parameter: string, parameterType?: string) =>
    phasesOf({ label, parameter, parameterType }).map(
      ({ name, angle }) => `${name} ${degreesText(angle)}`,
    );
  expect(phases("P(λ)", "-45", "degree")).toEqual(["λ −45°"]);
  expect(phases("U1(λ)", "pi/3")).toEqual(["λ 60°"]);
  expect(phases("U2(φ,λ)", "pi/2,pi")).toEqual(["λ 180°", "φ 90°"]);
  expect(phases("U3(θ,φ,λ)", "1,pi/2,x")).toEqual(["λ ?", "φ 90°"]);
  expect(phases("TDG", "0")).toEqual(["Phase −45°"]);
  expect(phases("H", "0")).toEqual([]);
  expect(phases("CZ", "0")).toEqual(["Phase 180°"]);
  expect(phases("CP(λ)", "-90", "degree")).toEqual(["λ −90°"]);
  expect(phases("RZ(θ)", "90", "degree")).toEqual([]);
});
