import { useState } from "react";
import { Edge, Handle, Position } from "reactflow";
import { useStore } from "@/config/store";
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
  className,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  className?: string;
}) => (
  <label className="flex flex-col items-center w-full">
    <span className={LABEL_CLASS}>{label}</span>
    <select
      className={cn(FIELD_CLASS, className)}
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

/** Field for a number of at least 1, keeps the last valid number if it is left empty. */
export const CountField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <label className="flex flex-col items-center w-full">
      <span className={LABEL_CLASS}>{label}</span>
      <input
        type="text"
        inputMode="numeric"
        className={FIELD_CLASS}
        value={draft ?? String(value)}
        onChange={(e) => {
          const text = e.target.value.replace(/\D/g, "");
          setDraft(text);
          if (Number(text) >= 1) onChange(Number(text));
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  );
};

/** Text field that only passes on valid text and keeps the last valid one. */
export const TextField = ({
  label,
  value,
  isValid,
  onChange,
  className,
}: {
  label: string;
  value: string;
  isValid: (text: string) => boolean;
  onChange: (value: string) => void;
  className?: string;
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <label className="flex flex-col items-center w-full">
      <span className={LABEL_CLASS}>{label}</span>
      <input
        type="text"
        className={cn(
          FIELD_CLASS,
          className,
          draft !== null &&
            !isValid(draft) &&
            "border-red-500 focus:border-red-500",
        )}
        value={draft ?? value}
        onChange={(e) => {
          setDraft(e.target.value);
          if (isValid(e.target.value)) onChange(e.target.value);
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  );
};

export const InputPort = ({
  handleId,
  label,
  optional,
}: {
  handleId: string;
  label: string;
  optional?: boolean;
}) => {
  const isConnected = useStore((state: { edges: Edge[] }) =>
    state.edges.some((edge) => edge.targetHandle === handleId),
  );

  return (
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
        className={cn(
          "z-10 classical-circle-port-operation -left-[6px]",
          !optional || isConnected
            ? "!bg-orange-300 !border-black"
            : "!bg-gray-200 !border-dashed !border-gray-500",
        )}
        style={{ width: 12, height: 12, top: "50%" }}
      />
      <div className="flex flex-col items-start leading-tight pl-2">
        <span className="text-black text-sm">{label}</span>
        <span className="text-[10px] text-gray-600">type: array</span>
      </div>
    </div>
  );
};
