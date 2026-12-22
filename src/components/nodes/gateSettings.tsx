import { Node } from "reactflow";
import { shallow } from "zustand/shallow";
import { cuMatrixFormatError } from "@/backend";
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

const inputClass = (isInvalid: boolean) =>
  cn(
    "w-full min-w-0 px-1 text-xs text-black bg-white border-2 outline-none",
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
  const isCu = data.label === "CU";
  if (!uAngles && !hasAngle && !isCu) return null;

  // the angles of U gates are always in radians
  const unit = uAngles ? "radian" : angleUnit(data);
  const uValues = String(data.parameter ?? "").split(",");
  const isInvalidAngle = uAngles
    ? uAngles.some((_, i) => evaluateAngle(uValues[i]) === null)
    : evaluateAngle(data.parameter) === null;

  let error: string | null = null;
  if (isCu) {
    error = cuMatrixFormatError(data.matrix);
  } else if (isInvalidAngle) {
    error =
      unit === "radian"
        ? "enter a number or an expression with pi, e.g. pi/2"
        : "enter a number";
  }

  return (
    <div className="nodrag nopan absolute top-full -left-px w-[110px] z-10 text-left cursor-default">
      <div
        className="border border-t-0 border-solid bg-white shadow-md"
        style={{ borderColor }}
      >
        {isCu ? (
          <>
            <label className="flex items-center justify-between pl-1 text-xs text-black">
              Control value
              <select
                value={String(data.controlValue ?? "0")}
                onChange={(e) =>
                  updateNodeValue(id, "controlValue", e.target.value)
                }
                className="h-6 text-xs text-black bg-white outline-none"
              >
                <option value="0">0</option>
                <option value="1">1</option>
              </select>
            </label>
            <label className="block border-t border-gray-300 text-xs text-black">
              <span className="pl-1">Matrix</span>
              <textarea
                rows={2}
                value={data.matrix ?? ""}
                onChange={(e) => updateNodeValue(id, "matrix", e.target.value)}
                placeholder="[[0, 1], [1, 0]]"
                title={data.matrix ?? ""}
                className={cn(
                  "block resize-none nowheel",
                  inputClass(error !== null),
                )}
              />
            </label>
          </>
        ) : uAngles ? (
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
                  "h-5 mx-1 text-center",
                  inputClass(evaluateAngle(uValues[index]) === null),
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
              className={cn("h-6 text-center", inputClass(error !== null))}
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

      {error && (
        <div className="absolute top-full left-0 mt-1 bg-white text-xs text-red-600 border border-red-400 px-2 py-1 rounded shadow w-max max-w-[300px]">
          {error[0].toUpperCase() + error.slice(1)}.
        </div>
      )}
    </div>
  );
};
