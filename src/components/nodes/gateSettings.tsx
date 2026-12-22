import { Node } from "reactflow";
import { shallow } from "zustand/shallow";
import { useStore } from "@/config/store";
import {
  parameterized_one_qubit,
  parameterized_two_qubit,
  u_gate_parameters,
} from "@/constants";
import {
  angleUnit,
  convertAngleText,
  evaluateAngle,
  type AngleUnit,
} from "@/lib/gateAngles";
import { cn } from "@/lib/utils";

const selector = (state: {
  updateNodeValue: (nodeId: string, field: string, value: any) => void;
  updateNodeValues: (nodeId: string, values: Record<string, any>) => void;
}) => ({
  updateNodeValue: state.updateNodeValue,
  updateNodeValues: state.updateNodeValues,
});

const angleInputClass = (isInvalid: boolean) =>
  cn(
    "w-full min-w-0 px-1 text-xs text-center text-black bg-white border-2 outline-none",
    isInvalid ? "border-red-500" : "border-transparent focus:border-blue-300",
  );

interface GateSettingsProps {
  node: Node;
  borderColor: string;
}

/**
 * Input fields of a gate, attached below its box. They are positioned absolutely,
 * so the size of the gate and the position of its ports do not change.
 */
export const GateSettings = ({ node, borderColor }: GateSettingsProps) => {
  const { id } = node;
  const { updateNodeValue, updateNodeValues } = useStore(selector, shallow);
  const data = useStore(
    (state) => state.nodes.find((n) => n.id === id)?.data ?? node.data,
  );

  const uAngles = u_gate_parameters[data.label];
  const hasAngle =
    parameterized_one_qubit.includes(data.label) ||
    parameterized_two_qubit.includes(data.label);
  if (!uAngles && !hasAngle) return null;

  // the angles of U gates are always in radians
  const unit = uAngles ? "radian" : angleUnit(data);
  const uValues = String(data.parameter ?? "").split(",");
  const isInvalid = uAngles
    ? uAngles.some((_, i) => evaluateAngle(uValues[i]) === null)
    : evaluateAngle(data.parameter) === null;

  return (
    <div className="nodrag nopan absolute top-full -left-px w-[110px] z-10 cursor-default">
      <div
        className="border border-t-0 border-solid bg-white shadow-md"
        style={{ borderColor }}
      >
        {uAngles ? (
          uAngles.map((angle, index) => (
            <label
              key={angle}
              className="flex items-center h-5 px-1 text-xs text-black"
            >
              {angle}
              <input
                type="text"
                aria-label={`Angle ${angle}`}
                title={uValues[index] ?? ""}
                value={uValues[index] ?? ""}
                onChange={(e) => {
                  const input = e.target;
                  if (input.value.includes(",")) {
                    const cursor = input.selectionStart;
                    input.value = input.value.replace(/,/g, ".");
                    input.setSelectionRange(cursor, cursor);
                  }
                  const next = uAngles.map((_, i) => uValues[i] ?? "0");
                  next[index] = input.value;
                  updateNodeValue(id, "parameter", next.join(","));
                }}
                placeholder="e.g. pi/2"
                className={cn(
                  "h-5 mx-1",
                  angleInputClass(evaluateAngle(uValues[index]) === null),
                )}
              />
              rad
            </label>
          ))
        ) : (
          <div className="flex">
            <input
              type="text"
              aria-label="Angle"
              title={String(data.parameter ?? "")}
              value={data.parameter ?? ""}
              onChange={(e) => updateNodeValue(id, "parameter", e.target.value)}
              placeholder={unit === "degree" ? "e.g. 90" : "e.g. pi/2"}
              className={cn("h-6", angleInputClass(isInvalid))}
            />
            <select
              aria-label="Angle unit"
              value={unit}
              onChange={(e) => {
                const newUnit = e.target.value as AngleUnit;
                updateNodeValues(id, {
                  parameter: convertAngleText(data.parameter, unit, newUnit),
                  parameterType: newUnit,
                });
              }}
              className="h-6 flex-shrink-0 text-xs text-black bg-white border-l border-gray-300 outline-none"
            >
              <option value="degree">deg</option>
              <option value="radian">rad</option>
            </select>
          </div>
        )}
      </div>

      {isInvalid && (
        <div className="absolute top-full left-0 mt-1 bg-white text-xs text-red-600 border border-red-400 px-2 py-1 rounded shadow whitespace-nowrap">
          Enter a number
          {unit === "radian" ? " or an expression with pi, e.g. pi/2" : ""}.
        </div>
      )}
    </div>
  );
};
