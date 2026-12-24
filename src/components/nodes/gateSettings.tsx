import { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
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

const fieldClass = (isInvalid = false) =>
  cn(
    "text-xs text-black bg-white border-2 rounded-full outline-none",
    isInvalid ? "border-red-500" : "border-blue-300 focus:border-blue-500",
  );

const FieldSelect = ({ className, ...props }: ComponentProps<"select">) => (
  <span className="relative flex-shrink-0">
    <select
      className={cn(
        "block h-6 pl-1.5 pr-3.5 appearance-none bg-none",
        fieldClass(),
        className,
      )}
      {...props}
    />
    <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-black pointer-events-none" />
  </span>
);

interface GateSettingsProps {
  node: Node;
  borderColor: string;
  gateHeight: number;
  glow?: string;
}

export const hasGateSettings = (label: string) =>
  label === "CU" ||
  !!u_gate_parameters[label] ||
  parameterized_one_qubit.includes(label) ||
  parameterized_two_qubit.includes(label);

/**
 * Height of the fields inside the box of a one-qubit gate, which stays a square. 0 for
 * other gates, their fields extend the box downwards.
 */
export const innerSettingsHeight = (label: string) => {
  if (parameterized_one_qubit.includes(label)) return 30;
  const angles = u_gate_parameters[label];
  return angles ? angles.length * 22 + 6 : 0;
};

/**
 * Input fields of a gate. They are positioned absolutely, so the size of the gate and
 * the position of its ports do not change.
 */
export const GateSettings = ({
  node,
  borderColor,
  gateHeight,
  glow,
}: GateSettingsProps) => {
  const { id } = node;
  const { updateNodeValue, updateNodeValues } = useStore(selector, shallow);
  const data = useStore(
    (state) => state.nodes.find((n) => n.id === id)?.data ?? node.data,
  );

  if (!hasGateSettings(data.label)) return null;
  const uAngles = u_gate_parameters[data.label];
  const isCu = data.label === "CU";
  const isInside = innerSettingsHeight(data.label) > 0;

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
    <div
      className={cn(
        "nodrag nopan absolute text-left cursor-default",
        isInside ? "inset-x-0 bottom-0" : "top-full -left-px w-[110px] -mt-px",
      )}
    >
      {!isInside && (
        <div
          className="gate-ring absolute inset-x-0 bottom-0 pointer-events-none"
          style={{ top: 2 - gateHeight, boxShadow: glow }}
        />
      )}
      <div
        className={cn(
          "relative pt-0.5 pb-1",
          isInside
            ? uAngles
              ? "px-2"
              : "px-1"
            : "px-1 border border-t-0 border-solid bg-blue-100 shadow-md",
        )}
        style={{ borderColor }}
      >
        {isCu ? (
          <>
            <label className="flex items-center justify-between text-[11px] text-black whitespace-nowrap">
              Control value
              <FieldSelect
                value={String(data.controlValue ?? "0")}
                onChange={(e) =>
                  updateNodeValue(id, "controlValue", e.target.value)
                }
                className="w-[34px]"
              >
                <option value="0">0</option>
                <option value="1">1</option>
              </FieldSelect>
            </label>
            <label className="block text-[11px] text-black">
              Matrix
              <textarea
                rows={2}
                value={data.matrix ?? ""}
                onChange={(e) => updateNodeValue(id, "matrix", e.target.value)}
                placeholder="[[0, 1], [1, 0]]"
                title={data.matrix ?? ""}
                className={cn(
                  "block w-full px-1.5 resize-none nowheel",
                  fieldClass(error !== null),
                  "rounded-xl",
                )}
              />
            </label>
          </>
        ) : uAngles ? (
          uAngles.map((angle, index) => (
            <label
              key={angle}
              className="flex items-center h-[22px] px-0.5 text-xs text-black"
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
                  "h-5 w-full min-w-0 mx-1 px-1 text-center",
                  fieldClass(evaluateAngle(uValues[index]) === null),
                )}
              />
              rad
            </label>
          ))
        ) : (
          <div className="flex gap-1">
            <input
              type="text"
              aria-label="Angle"
              title={String(data.parameter ?? "")}
              value={data.parameter ?? ""}
              onChange={(e) => updateNodeValue(id, "parameter", e.target.value)}
              placeholder={unit === "degree" ? "e.g. 90" : "e.g. pi/2"}
              className={cn(
                "h-6 w-full min-w-0 px-0.5 text-center",
                fieldClass(error !== null),
              )}
            />
            <FieldSelect
              aria-label="Angle unit"
              value={unit}
              onChange={(e) => {
                const newUnit = e.target.value as AngleUnit;
                updateNodeValues(id, {
                  parameter: convertAngleText(data.parameter, unit, newUnit),
                  parameterType: newUnit,
                });
              }}
              className="w-[48px]"
            >
              <option value="degree">deg</option>
              <option value="radian">rad</option>
            </FieldSelect>
          </div>
        )}
      </div>

      {error && (
        <div className="absolute top-full left-0 mt-2.5 bg-white text-xs text-red-600 border border-red-400 px-2 py-1 rounded shadow w-max max-w-[300px]">
          {error[0].toUpperCase() + error.slice(1)}.
        </div>
      )}
    </div>
  );
};
