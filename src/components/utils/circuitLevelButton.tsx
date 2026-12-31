import { useStore } from "@/config/store";
import { hasCircuitLevel } from "@/lib/circuitLevel";
import { circuitBlockedReason } from "@/lib/circuitReadiness";
import { operatorWithoutGuarantee } from "@/lib/nodeSpecs";

/** Event that asks App to open a block to its circuit level (see showCircuitLevel). */
export const SHOW_CIRCUIT_LEVEL_EVENT = "lcm-show-circuit-level";

/**
 * "▸ Circuit" button in the header of a block: replaces the block by the gates it
 * compiles to. It is greyed out while an input or setting that decides the gates is
 * missing; the reason is shown on hover, and as a message on click.
 */
export function CircuitLevelButton({ nodeId }: { nodeId: string }) {
  const isShown = useStore((state) =>
    hasCircuitLevel(state.nodes.find((n) => n.id === nodeId)),
  );
  const blockedReason = useStore((state) => {
    const node = state.nodes.find((n) => n.id === nodeId);
    return node ? circuitBlockedReason(node, state.nodes, state.edges) : null;
  });
  const notGuaranteed = useStore((state) =>
    operatorWithoutGuarantee(state.nodes.find((n) => n.id === nodeId)),
  );
  if (!isShown) return null;

  return (
    <div className="ml-auto flex-shrink-0 pl-1.5">
      <button
        // not `disabled`, because a disabled button shows no tooltip in some browsers
        aria-disabled={!!blockedReason}
        onClick={(e) => {
          e.stopPropagation();
          window.dispatchEvent(
            new CustomEvent(SHOW_CIRCUIT_LEVEL_EVENT, { detail: { nodeId } }),
          );
        }}
        className={`nodrag flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-blue-700 text-blue-900 bg-white/70 transition-colors whitespace-nowrap ${
          blockedReason ? "opacity-40 cursor-not-allowed" : "hover:bg-white"
        }`}
        title={
          blockedReason ??
          (notGuaranteed &&
            `The backend may have no implementation for "${notGuaranteed.label}".`) ??
          "Show the qubits and gates of this block. Collapse the group to get the block back."
        }
      >
        ▸ Circuit
      </button>
    </div>
  );
}
