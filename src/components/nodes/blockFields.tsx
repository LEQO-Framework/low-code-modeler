import { Handle, Position } from "reactflow";
import { cn } from "@/lib/utils";
import { classicalConstructColor } from "@/constants";

export const LABEL_CLASS =
  "text-xs font-semibold text-gray-700 text-center mb-1";
export const FIELD_CLASS =
  "nodrag w-full p-1 text-sm text-center text-black border-2 border-blue-200 rounded-full outline-none focus:border-blue-400 transition-colors";

export const SelectField = ({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) => (
  <label className="flex flex-col items-center w-full">
    <span className={LABEL_CLASS}>{label}</span>
    <select
      className={FIELD_CLASS}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

export const InputPort = ({
  handleId,
  label,
  optional,
}: {
  handleId: string;
  label: string;
  optional?: boolean;
}) => (
  <div
    className={cn(
      "relative p-2 w-[130px] -ml-4 rounded-r-[20px]",
      optional && "border border-dashed border-gray-400 border-l-0",
    )}
    style={{ backgroundColor: classicalConstructColor }}
  >
    <Handle
      type="target"
      id={handleId}
      position={Position.Left}
      className="z-10 classical-circle-port-operation !bg-orange-300 !border-black -left-[6px]"
      style={{ width: 12, height: 12, top: "50%" }}
    />
    <div className="flex flex-col items-start leading-tight pl-2">
      <span className="text-black text-sm">{label}</span>
      <span className="text-[10px] text-gray-600">type: array</span>
    </div>
  </div>
);
