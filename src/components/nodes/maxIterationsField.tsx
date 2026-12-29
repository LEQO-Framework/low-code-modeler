import { useState } from "react";
import { cn } from "@/lib/utils";
import { FIELD_CLASS, LABEL_CLASS } from "./blockFields";

const DEFAULT_FIXED = 100;

/** Field for the maximum number of iterations, null if it is chosen automatically. */
export const MaxIterationsField = ({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-center w-full">
      <span className={LABEL_CLASS}>Max. iterations:</span>
      <div className="flex gap-1 w-full">
        <select
          aria-label="Max. iterations"
          className={cn(FIELD_CLASS, "min-w-0")}
          value={value === null ? "automatic" : "fixed"}
          onChange={(e) =>
            onChange(e.target.value === "fixed" ? DEFAULT_FIXED : null)
          }
        >
          <option value="automatic">Automatic</option>
          <option value="fixed">Fixed</option>
        </select>
        {value !== null && (
          <input
            type="text"
            inputMode="numeric"
            aria-label="Number of iterations"
            className={cn(FIELD_CLASS, "w-[56px] flex-shrink-0")}
            value={draft ?? String(value)}
            onChange={(e) => {
              const text = e.target.value.replace(/\D/g, "");
              setDraft(text);
              if (Number(text) >= 1) onChange(Number(text));
            }}
            onBlur={() => setDraft(null)}
          />
        )}
      </div>
    </div>
  );
};
