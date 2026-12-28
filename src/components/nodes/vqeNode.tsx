import { memo, useEffect, useState } from "react";
import { Handle, Position, Node } from "reactflow";
import { useStore } from "@/config/store";
import { shallow } from "zustand/shallow";
import { cn } from "@/lib/utils";
import OutputPort from "../utils/outputPort";
import { AlertCircle } from "lucide-react";
import { classicalConstructColor } from "@/constants";
import { ANSATZE, OPTIMIZERS } from "@/lib/nodeSpecs";
import { awareness } from "@/yjs";

const selector = (state: any) => ({
  updateNodeValue: state.updateNodeValue,
  setSelectedNode: state.setSelectedNode,
  nodes: state.nodes,
  edges: state.edges,
});

const LABEL_CLASS = "text-xs font-semibold text-gray-700 text-center mb-1";
const FIELD_CLASS =
  "nodrag w-full p-1 text-sm text-center text-black border-2 border-blue-200 rounded-full outline-none focus:border-blue-400 transition-colors";

const SelectField = ({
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

/** Field for a number of at least 1, keeps the last valid number if it is left empty. */
const CountField = ({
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

export const VQENode = memo((node: Node) => {
  const { id, data, selected } = node;
  const { updateNodeValue, setSelectedNode, nodes, edges } = useStore(
    selector,
    shallow,
  );

  const [observable, setObservable] = useState(data.observable ?? "Z0Z1");
  const [outputs, setOutputs] = useState(data.outputs || []);
  const [outputIdentifierError, setOutputIdentifierError] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const startsWithDigitError = /^\d/.test(data.outputIdentifier || "");

  useEffect(() => {
    setObservable(data.observable ?? "Z0Z1");
  }, [data.observable]);

  const handleChange = (field: string, value: any) =>
    updateNodeValue(id, field, value);

  const [remoteHighlightColor, setRemoteHighlightColor] = useState<
    string | null
  >(null);

  useEffect(() => {
    const checkRemoteSelection = () => {
      let foundColor: string | null = null;
      awareness.getStates().forEach((state: any) => {
        if (state.cursor && state.cursor.mySelectedNodeId === id) {
          foundColor = state.cursor.color;
        }
      });
      setRemoteHighlightColor(foundColor);
    };

    checkRemoteSelection();
    awareness.on("change", checkRemoteSelection);
    return () => {
      awareness.off("change", checkRemoteSelection);
    };
  }, [id]);

  return (
    <div className="grand-parent">
      <div
        className="w-[320px] h-[460px] bg-white border border-solid shadow-md relative flex flex-col"
        style={{
          borderColor:
            remoteHighlightColor ?? (selected ? "#3B82F6" : "#374151"),
          boxShadow: remoteHighlightColor
            ? `0 0 0 3px ${remoteHighlightColor}40, 0 0 12px ${remoteHighlightColor}`
            : undefined,
        }}
      >
        {(outputIdentifierError || startsWithDigitError) && (
          <div className="absolute top-2 right-[-40px] group z-20">
            <AlertCircle className="text-red-600 w-5 h-5" />
            <div className="absolute top-5 left-[30px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-2 rounded shadow min-w-[200px] flex flex-col gap-1">
              {startsWithDigitError && (
                <div>• Identifier starts with a number.</div>
              )}
              {outputIdentifierError && <div>• Identifier is not unique.</div>}
            </div>
          </div>
        )}

        {/* HEADER */}
        <div className="w-full h-[52px] bg-blue-300 py-1 px-2 flex items-center">
          <img
            src="patterns/vqe_icon.png"
            alt="VQE icon"
            className="w-[40px] h-[40px] object-contain flex-shrink-0"
          />
          <div className="h-full w-[1px] bg-black mx-2" />
          <span className="font-semibold leading-none text-black pl-[80px]">
            VQE
          </span>
        </div>

        {/* CONFIGURATION BODY */}
        <div className="px-4 py-2 mt-1 flex flex-col gap-3">
          <label className="flex flex-col items-center w-full">
            <span className={LABEL_CLASS}>Hamiltonian:</span>
            <input
              type="text"
              placeholder="e.g. 0.5*X0X1 - 1.0*Z0"
              className={FIELD_CLASS}
              value={observable}
              onChange={(e) => {
                setObservable(e.target.value);
                handleChange("observable", e.target.value);
              }}
            />
          </label>

          <div className="flex gap-2">
            <CountField
              label="Qubits:"
              value={Number(data.numQubits) || 2}
              onChange={(value) => handleChange("numQubits", value)}
            />
            <CountField
              label="Layers:"
              value={Number(data.layers) || 1}
              onChange={(value) => handleChange("layers", value)}
            />
          </div>

          <SelectField
            label="Ansatz:"
            value={data.ansatz || "HardwareEfficient"}
            options={ANSATZE}
            onChange={(value) => handleChange("ansatz", value)}
          />

          <SelectField
            label="Optimizer:"
            value={data.optimizer || "NELDER_MEAD"}
            options={OPTIMIZERS}
            onChange={(value) => handleChange("optimizer", value)}
          />

          {/* INPUT PORT */}
          <div
            className="relative p-2 w-[130px] -ml-4 rounded-r-[20px] border border-dashed border-gray-400 border-l-0"
            style={{ backgroundColor: classicalConstructColor }}
          >
            <Handle
              type="target"
              id={`classicalHandleVQEInput0${id}`}
              position={Position.Left}
              className="z-10 classical-circle-port-operation !bg-orange-300 !border-black -left-[6px]"
              style={{ width: 12, height: 12, top: "50%" }}
            />
            <div className="flex flex-col items-start leading-tight pl-2">
              <span className="text-black text-sm">Parameters (θ)</span>
              <span className="text-[10px] text-gray-600">type: array</span>
            </div>
          </div>
        </div>

        {/* OUTPUT PORT */}
        <div className="custom-node-port-out absolute bottom-4 right-0">
          <OutputPort
            node={node}
            index={0}
            type={"quantum"}
            sizeRequired={false}
            nodes={nodes}
            outputs={outputs}
            setOutputs={setOutputs}
            edges={edges}
            sizeError={sizeError}
            outputIdentifierError={
              outputIdentifierError || startsWithDigitError
            }
            updateNodeValue={updateNodeValue}
            setOutputIdentifierError={setOutputIdentifierError}
            setSizeError={setSizeError}
            setSelectedNode={setSelectedNode}
            active={true}
          />
        </div>
      </div>
    </div>
  );
});

VQENode.displayName = "VQENode";
