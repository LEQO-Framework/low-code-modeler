import { qiskitExecutionProblem } from "../../lib/qiskitExecution";
import Modal from "./Modal";

interface QiskitModalProps {
  /** Generated Python code, the modal is open while it is set. */
  code: string | null;
  modelName?: string;
  onClose: () => void;
  onExecute: (code: string) => void;
  showToast: (message: string, type: "success" | "error" | "info") => void;
}

/** Shows the Qiskit code of a model, which can be copied or saved as Python file. */
export const QiskitModal = ({
  code,
  modelName,
  onClose,
  onExecute,
  showToast,
}: QiskitModalProps) => {
  const executionProblem = code === null ? null : qiskitExecutionProblem(code);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code ?? "");
      showToast("Qiskit code copied.", "success");
    } catch {
      showToast("Could not copy the Qiskit code.", "error");
    }
  };

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([code ?? ""], { type: "text/x-python" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${modelName?.trim().replace(/[^\w-]+/g, "_") || "model"}.py`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      title="Qiskit Code"
      open={code !== null}
      onClose={onClose}
      className="w-full max-w-4xl"
      footer={
        <div className="flex justify-end space-x-2">
          <button
            className="btn btn-primary disabled:opacity-40"
            onClick={() => onExecute(code ?? "")}
            disabled={executionProblem !== null}
            title={
              executionProblem ?? "Execute this Qiskit circuit with Qunicorn"
            }
          >
            Execute
          </button>
          <button className="btn btn-secondary" onClick={download}>
            Download
          </button>
          <button className="btn btn-secondary" onClick={copy}>
            Copy
          </button>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      }
    >
      <div className="space-y-2">
        <p className="text-sm text-gray-600">
          Execute runs this circuit with Qunicorn. To run the downloaded file
          yourself, install the Python packages qiskit and qiskit-aer.
        </p>
        <pre className="max-h-[60vh] overflow-auto rounded border border-gray-200 bg-gray-50 p-3 text-xs">
          {code}
        </pre>
      </div>
    </Modal>
  );
};
