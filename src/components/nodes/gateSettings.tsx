import { Node } from "reactflow";
import { shallow } from "zustand/shallow";
import { useStore } from "@/config/store";
import { parameterized_one_qubit, parameterized_two_qubit } from "@/constants";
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

  const hasAngle =
    parameterized_one_qubit.includes(data.label) ||
    parameterized_two_qubit.includes(data.label);
  if (!hasAngle) return null;

  const unit = angleUnit(data);
  const isInvalid = evaluateAngle(data.parameter) === null;

  return (
    <div className="nodrag nopan absolute top-full -left-px w-[110px] z-10 cursor-default">
      <div
        className="flex border border-t-0 border-solid bg-white shadow-md"
        style={{ borderColor }}
      >
        <input
          type="text"
          aria-label="Angle"
          title={String(data.parameter ?? "")}
          value={data.parameter ?? ""}
          onChange={(e) => updateNodeValue(id, "parameter", e.target.value)}
          placeholder={unit === "degree" ? "e.g. 90" : "e.g. pi/2"}
          className={cn(
            "w-full min-w-0 h-6 px-1 text-xs text-center text-black bg-white border-2 outline-none",
            isInvalid
              ? "border-red-500"
              : "border-transparent focus:border-blue-300",
          )}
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

      {isInvalid && (
        <div className="absolute top-full left-0 mt-1 bg-white text-xs text-red-600 border border-red-400 px-2 py-1 rounded shadow whitespace-nowrap">
          Enter a number
          {unit === "radian" ? " or an expression with pi, e.g. pi/2" : ""}.
        </div>
      )}
    </div>
  );
};
