import { useState } from "react";
import { useStore } from "@/config/store";

const MIN_PORTS = 2;
const MAX_PORTS = 64;

const isValidCount = (val: string) =>
  /^\d+$/.test(val) && Number(val) >= MIN_PORTS && Number(val) <= MAX_PORTS;

/** Records undo entries again after the given number of frames. */
const resumeHistoryAfter = (frames: number) => {
  if (frames === 0) useStore.setState({ isReplayingHistory: false });
  else requestAnimationFrame(() => resumeHistoryAfter(frames - 1));
};

/** Sets a value of a block and removes the edges of removed ports in one undo step. */
export const changeValueAndPorts = (
  nodeId: string,
  field: string,
  value: any,
  removedHandles: string[],
) => {
  const { edges, onEdgesChange, updateNodeValue } = useStore.getState();
  const removedEdges = edges.filter(
    (edge) =>
      removedHandles.includes(edge.sourceHandle) ||
      removedHandles.includes(edge.targetHandle),
  );

  if (removedEdges.length > 0) {
    removedEdges.forEach(({ id }) => {
      onEdgesChange([{ id, type: "remove" }]);
      useStore.setState({ isReplayingHistory: true });
    });
    resumeHistoryAfter(4);
  }
  updateNodeValue(nodeId, field, value);
};

const changePortCount = (
  nodeId: string,
  field: string,
  handlePrefix: string,
  oldCount: number,
  newCount: number,
) => {
  const removedHandles = Array.from(
    { length: Math.max(0, oldCount - newCount) },
    (_, i) => `${handlePrefix}${newCount + i}${nodeId}`,
  );
  changeValueAndPorts(nodeId, field, newCount, removedHandles);
};

/** Field for the number of ports of a Splitter or Merger. */
export const PortCountField = ({
  nodeId,
  label,
  field,
  handlePrefix,
  count,
}: {
  nodeId: string;
  label: string;
  field: "numberInputs" | "numberOutputs";
  handlePrefix: string;
  count: number;
}) => {
  const [draft, setDraft] = useState<string | null>(null);
  const isInvalid = !!draft && !isValidCount(draft);

  const applyDraft = () => {
    if (draft !== null && isValidCount(draft) && Number(draft) !== count) {
      changePortCount(nodeId, field, handlePrefix, count, Number(draft));
    }
    setDraft(null);
  };

  return (
    <div className="nodrag w-[90px] text-center">
      <label
        htmlFor={`${field}-${nodeId}`}
        className="text-xs font-semibold text-gray-700"
      >
        {label}
      </label>
      <input
        id={`${field}-${nodeId}`}
        type="text"
        inputMode="numeric"
        value={draft ?? String(count)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={applyDraft}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="w-full p-1 mt-1 text-sm text-center text-black border-2 border-blue-200 rounded-full outline-none focus:border-blue-400"
      />
      {isInvalid && (
        <p className="text-red-500 text-[10px] mt-1">
          Must be {MIN_PORTS} to {MAX_PORTS}
        </p>
      )}
    </div>
  );
};
