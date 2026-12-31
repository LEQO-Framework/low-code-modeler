import Modal from "./Modal";
import { useEffect } from "react";

interface SendRequestModalProps {
  open: boolean;
  onClose: () => void;
  compilationTarget: string;
  containsPlaceholder: boolean;
  containsWorkflowNodes: boolean;
  containsPythonNodes: boolean;
  /** Blocks that cannot be exported to Qiskit. */
  qiskitProblems: { name: string | null; reason: string }[];
  setCompilationTarget: (target: string) => void;
  sendToBackend: () => void;
}

export const SendRequestModal = ({
  open,
  onClose,
  compilationTarget,
  containsPlaceholder,
  containsWorkflowNodes,
  containsPythonNodes,
  qiskitProblems,
  setCompilationTarget,
  sendToBackend,
}: SendRequestModalProps) => {
  const qasmUnavailable =
    containsPlaceholder || containsWorkflowNodes || containsPythonNodes;

  useEffect(() => {
    if (
      qasmUnavailable &&
      (compilationTarget === "qasm" || compilationTarget === "qiskit")
    ) {
      setCompilationTarget("workflow");
    } else if (compilationTarget === "qiskit" && qiskitProblems.length > 0) {
      setCompilationTarget("qasm");
    }
  }, [
    qasmUnavailable,
    qiskitProblems,
    compilationTarget,
    setCompilationTarget,
  ]);

  const unavailableHint = containsPlaceholder
    ? "(not available, placeholder present)"
    : containsWorkflowNodes
      ? "(not available, Machine Learning, File or String node present)"
      : containsPythonNodes
        ? "(not available, Python implementation present)"
        : "";

  return (
    <Modal
      title="Send Request To Low-Code Backend"
      open={open}
      onClose={onClose}
      footer={
        <div data-tour="mt-send" className="flex justify-end space-x-2">
          <button className="btn btn-primary" onClick={sendToBackend}>
            Send
          </button>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div data-tour="mt-compilation-target">
          <label className="block mb-1 font-semibold">Compilation Target</label>
          <select
            className="select select-bordered w-full"
            value={compilationTarget}
            onChange={(e) => setCompilationTarget(e.target.value)}
          >
            <option value="workflow">Workflow</option>
            <option value="qasm" disabled={qasmUnavailable}>
              OpenQASM3 {unavailableHint}
            </option>
            <option
              value="qiskit"
              disabled={qasmUnavailable || qiskitProblems.length > 0}
            >
              Qiskit{" "}
              {unavailableHint ||
                (qiskitProblems.length > 0
                  ? "(not available, unsupported blocks present)"
                  : "")}
            </option>
          </select>
        </div>
        {containsPythonNodes && (
          <p className="text-sm text-gray-600">
            The model contains a block with a Python implementation. Python code
            runs on a classical computer and cannot be expressed as an OpenQASM
            circuit, so the model can only be transformed into a workflow. The
            Python code is then executed as a service task by a generated
            service.
          </p>
        )}
        {!qasmUnavailable && qiskitProblems.length > 0 && (
          <div className="text-sm text-gray-600">
            <p>The model cannot be transformed into Qiskit code:</p>
            <ul className="list-disc pl-5 max-h-40 overflow-y-auto">
              {qiskitProblems.map(({ name, reason }, index) => (
                <li key={index}>{name ? `${name}: ${reason}` : reason}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
};
