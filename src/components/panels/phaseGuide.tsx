import { Node } from "reactflow";
import { useStore } from "@/config/store";
import { controlValues } from "@/lib/controlValue";
import { u_gate_parameters } from "@/constants";
import {
  PhaseDial,
  degreesText,
  gateAngles,
  hasFixedPhase,
} from "../nodes/beginnerGateIcon";

/** Phases shown by dials on the block, in the order in which they are applied. */
export function phasesOf(
  data: Node["data"],
): { name: string; angle: number | null }[] {
  const label = String(data?.label);
  if (hasFixedPhase(label))
    return [{ name: "Phase", angle: gateAngles(data)[0] }];
  const names = ["P(λ)", "CP(λ)"].includes(label)
    ? ["λ"]
    : u_gate_parameters[label];
  if (!names) return [];
  const angles = gateAngles(data);
  return ["λ", "φ"].flatMap((name) => {
    const i = names.indexOf(name);
    return i < 0 ? [] : [{ name, angle: angles[i] }];
  });
}

const LabelledDial = ({
  name,
  angle,
}: {
  name: string;
  angle: number | null;
}) => (
  <svg
    viewBox="0 0 130 112"
    className="w-[130px] text-gray-700"
    role="img"
    aria-label={`${name}: ${degreesText(angle)}`}
    fontSize={11}
    fill="currentColor"
    textAnchor="middle"
  >
    <PhaseDial x={65} y={49} r={29} angle={angle} />
    <text x={99} y={53} textAnchor="start">
      0°
    </text>
    <text x={65} y={14}>
      90°
    </text>
    <text x={31} y={53} textAnchor="end">
      180°
    </text>
    <text x={65} y={91}>
      −90°
    </text>
    <text x={65} y={108} fontSize={12} fontWeight={700}>
      {name}
      {name.length > 1 ? ": " : " = "}
      {degreesText(angle)}
    </text>
  </svg>
);

/** Explains the dials on the P and U gates to beginners, with the entered angles. */
export const PhaseGuide = ({ node }: { node: Node }) => {
  const data = useStore(
    (state: { nodes: Node[] }) =>
      state.nodes.find((n) => n.id === node.id)?.data ?? node.data,
  );
  const phases = phasesOf(data);
  if (!phases.length) return null;
  const controls = controlValues(data);

  return (
    <div className="mt-3" data-testid="phase-guide">
      <h3 className="text-sm font-medium text-start text-gray-700">
        How to read the phase
      </h3>
      <div className="mt-1 space-y-2 rounded-md border border-blue-400 bg-white p-2 text-left text-sm text-gray-700">
        <div className="flex flex-wrap justify-center gap-x-2">
          {phases.map((phase) => (
            <LabelledDial key={phase.name} {...phase} />
          ))}
        </div>
        <p>
          The hand shows by how much the gate shifts the 1 part of the qubit
          compared to the 0 part. No shift (0°) points to the right. A positive
          angle turns the hand counterclockwise, a negative one clockwise.
        </p>
        <p>
          Example: at 180° the sign of the 1 part is flipped, so 0 + 1 becomes 0
          − 1. {data.label === "Z" ? "This gate" : "The Z gate"} does exactly
          that.
        </p>
        {controls.length > 0 && (
          <p>
            Only the target is shown here: the shift happens only if the control
            is {controls[0]}.
          </p>
        )}
        {phases.length > 1 && (
          <p>On the block, λ is applied first (left) and φ last (right).</p>
        )}
        {data.label === "U3(θ,φ,λ)" && (
          <p>
            The bar between them is not a phase: it shows how likely the result
            is 1 for a qubit that starts as 0. The angle θ sets it.
          </p>
        )}
      </div>
    </div>
  );
};
