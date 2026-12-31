import { CheckCircle2, Circle } from "lucide-react";
import type { Edge, Node } from "reactflow";
import { shallow } from "zustand/shallow";
import { useStore } from "@/config/store";
import { firstCircuitProgress, type StarterExample } from "@/lib/explorer";

interface FirstCircuitGuideProps {
  isOpen: boolean;
  onToggle: () => void;
  onOpenExample: (example: StarterExample) => void;
  onStartTutorial: () => void;
  onTransform: () => void;
  /** Whether the model was transformed, so that there is code to execute. */
  canExecute: boolean;
  onExecute: () => void;
}

const EXAMPLES: { name: StarterExample; label: string; title: string }[] = [
  {
    name: "hello_quantum",
    label: "Coin toss",
    title: "One qubit that gives 0 or 1 at random",
  },
  {
    name: "bell_state_phi_plus",
    label: "Entangled qubits",
    title: "Two qubits that always give the same result",
  },
  {
    name: "grover_building_blocks",
    label: "Search",
    title: "Finds an entry with Grover's search algorithm, step by step",
  },
];

const selector = (state: { nodes: Node[]; edges: Edge[] }) =>
  firstCircuitProgress(state.nodes, state.edges);

/** Steps of a first circuit in the palette, closed until the user opens them. */
export function FirstCircuitGuide({
  isOpen,
  onToggle,
  onOpenExample,
  onStartTutorial,
  onTransform,
  canExecute,
  onExecute,
}: FirstCircuitGuideProps) {
  const { isEmpty, hasQubit, hasGate, hasMeasurement } = useStore(
    selector,
    shallow,
  );

  const steps = [
    {
      done: hasQubit,
      title: "Add a qubit",
      help: "Drag the Qubit block below onto the canvas.",
    },
    {
      done: hasGate,
      title: "Change it with a gate",
      help: "Add Hadamard (H). Drag a line from the square on the right of the qubit to the square on the left of the gate.",
    },
    {
      done: hasMeasurement,
      title: "Read out the result",
      help: "Add “Readout the Result” and connect the gate to it.",
    },
  ];
  const current = steps.findIndex((step) => !step.done);

  return (
    <div className="first-circuit-guide mb-2 rounded-md border border-gray-200 text-left text-sm text-gray-700">
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left font-medium hover:bg-gray-100"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span
          className={`shrink-0 text-[10px] text-gray-400 transition-transform ${isOpen ? "rotate-90" : ""}`}
          aria-hidden
        >
          ▶
        </span>
        <span className="flex-1">Build your first circuit</span>
        <span className="text-xs text-gray-500">
          {steps.filter((step) => step.done).length}/{steps.length}
        </span>
      </button>

      {isOpen && (
        <div className="px-2 pb-2">
          <ol className="space-y-1.5">
            {steps.map(({ done, title, help }, index) => (
              <li key={title} className="flex gap-2">
                {done ? (
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-green-600"
                    aria-label="Done"
                  />
                ) : (
                  <Circle
                    className="mt-0.5 h-4 w-4 shrink-0 text-gray-400"
                    aria-label="Open"
                  />
                )}
                <div>
                  <span className={index === current ? "font-semibold" : ""}>
                    {title}
                  </span>
                  {index === current && (
                    <p className="text-xs text-gray-500">{help}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {current === -1 && (
            <div className="mt-2 flex flex-col items-start gap-2">
              <button className="btn btn-primary" onClick={onTransform}>
                Transform model
              </button>
              <button
                className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-50"
                onClick={onExecute}
                disabled={!canExecute}
              >
                Execute
              </button>
              {!canExecute && (
                <p className="text-xs text-gray-500">
                  You can execute the model once its transformation is finished.
                </p>
              )}
            </div>
          )}

          {/* only on an empty canvas, since an example replaces the model */}
          {isEmpty && (
            <div className="mt-2 border-t border-gray-200 pt-2">
              <p className="mb-1 text-xs text-gray-500">
                Or start with an example or the tutorial:
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {EXAMPLES.map(({ name, label, title }) => (
                  <button
                    key={name}
                    type="button"
                    className="text-blue-600 underline"
                    onClick={() => onOpenExample(name)}
                    title={title}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  className="text-blue-600 underline"
                  onClick={onStartTutorial}
                >
                  Tutorial
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
