import { memo, useEffect, useState } from "react";
import { Node } from "reactflow";
import { useStore } from "@/config/store";
import { shallow } from "zustand/shallow";
import { cn } from "@/lib/utils";
import OutputPort from "../utils/outputPort";
import { AlertCircle } from "lucide-react";
import { GOALS, OPTIMIZERS, RUN_ON } from "@/lib/nodeSpecs";
import {
  candidatesError,
  countCouplings,
  DEFAULT_LAYERS,
  parseQubo,
  quboError,
  quboHandle,
  quboText,
} from "@/lib/qubo";
import { awareness } from "@/yjs";
import {
  FIELD_CLASS,
  InputPort,
  LABEL_CLASS,
  SelectField,
} from "./blockFields";
import { MaxIterationsField } from "./maxIterationsField";

const selector = (state: any) => ({
  updateNodeValue: state.updateNodeValue,
  setSelectedNode: state.setSelectedNode,
  nodes: state.nodes,
  edges: state.edges,
});

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/** Checkbox of an algorithm with the numbers of layers to choose from. */
const AlgorithmField = ({
  name,
  checked,
  layers,
  onCheckedChange,
  onLayersChange,
}: {
  name: string;
  checked: boolean;
  layers: string;
  onCheckedChange: (checked: boolean) => void;
  onLayersChange: (layers: string) => void;
}) => {
  const [text, setText] = useState(layers);

  useEffect(() => {
    setText(layers);
  }, [layers]);

  return (
    <div className="flex items-center gap-2 text-sm text-black">
      <label className="nodrag flex items-center gap-2 w-[76px]">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onCheckedChange(e.target.checked)}
        />
        {name}
      </label>
      <label className="flex items-center gap-2 flex-1">
        <span className="text-xs text-gray-700">Layers:</span>
        <input
          type="text"
          aria-label={`Layers of ${name}`}
          placeholder="e.g. 1, 2"
          className={cn(FIELD_CLASS, "min-w-0", !checked && "opacity-40")}
          disabled={!checked}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onLayersChange(e.target.value);
          }}
        />
      </label>
    </div>
  );
};

export const QUBONode = memo((node: Node) => {
  const { id, data, selected } = node;
  const { updateNodeValue, setSelectedNode, nodes, edges } = useStore(
    selector,
    shallow,
  );

  const [outputs, setOutputs] = useState(data.outputs || []);
  const [outputIdentifierError, setOutputIdentifierError] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const startsWithDigitError = /^\d/.test(data.outputIdentifier || "");
  const matrix = quboText(id, nodes, edges);
  const matrixError = matrix === null ? null : quboError(matrix);
  const algorithmError = candidatesError(data);
  const hasError =
    outputIdentifierError ||
    startsWithDigitError ||
    !!matrixError ||
    !!algorithmError;
  const qubo = matrix === null || matrixError ? null : parseQubo(matrix);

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
        className="w-[320px] h-[560px] bg-white border border-solid shadow-md relative flex flex-col"
        style={{
          borderColor:
            remoteHighlightColor ?? (selected ? "#3B82F6" : "#374151"),
          boxShadow: remoteHighlightColor
            ? `0 0 0 3px ${remoteHighlightColor}40, 0 0 12px ${remoteHighlightColor}`
            : undefined,
        }}
      >
        {hasError && (
          <div className="absolute top-2 right-[-40px] group z-20 text-red-600">
            <AlertCircle className="w-5 h-5" />
            <div className="absolute top-5 left-[30px] z-10 bg-white text-xs border border-current px-3 py-2 rounded shadow w-[240px] break-words flex flex-col gap-1">
              {startsWithDigitError && (
                <div>• Identifier starts with a number.</div>
              )}
              {outputIdentifierError && <div>• Identifier is not unique.</div>}
              {matrixError && <div>• {matrixError}</div>}
              {algorithmError && <div>• {algorithmError}</div>}
            </div>
          </div>
        )}

        {/* HEADER */}
        <div className="w-full h-[52px] bg-blue-300 py-1 px-2 flex items-center">
          <img
            src="patterns/qubo_icon.svg"
            alt="QUBO Solver icon"
            className="w-[40px] h-[40px] object-contain flex-shrink-0"
          />
          <div className="h-full w-[1px] bg-black mx-2" />
          <span className="font-semibold leading-none text-black pl-[60px]">
            QUBO Solver
          </span>
        </div>

        {/* CONFIGURATION BODY */}
        <div className="px-4 py-2 mt-1 flex flex-col gap-3">
          <SelectField
            label="Goal:"
            value={data.goal || "minimize"}
            options={GOALS}
            onChange={(value) => handleChange("goal", value)}
          />

          <div className="flex items-center gap-3">
            <InputPort handleId={quboHandle(id)} label="QUBO matrix" />
            <span className="text-xs text-gray-600">
              {qubo && (
                <>
                  {plural(qubo.length, "variable")},
                  <br />
                  {plural(countCouplings(qubo), "coupling")}
                </>
              )}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className={LABEL_CLASS}>Algorithms to choose from:</span>
            <AlgorithmField
              name="QAOA"
              checked={data.useQaoa ?? true}
              layers={data.qaoaLayers ?? DEFAULT_LAYERS}
              onCheckedChange={(value) => handleChange("useQaoa", value)}
              onLayersChange={(value) => handleChange("qaoaLayers", value)}
            />
            <AlgorithmField
              name="VQE"
              checked={data.useVqe ?? true}
              layers={data.vqeLayers ?? DEFAULT_LAYERS}
              onCheckedChange={(value) => handleChange("useVqe", value)}
              onLayersChange={(value) => handleChange("vqeLayers", value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <SelectField
              label="Optimizer:"
              value={data.optimizer || "COBYLA"}
              options={OPTIMIZERS}
              onChange={(value) => handleChange("optimizer", value)}
            />
            <MaxIterationsField
              value={data.maxIterations ?? null}
              onChange={(value) => handleChange("maxIterations", value)}
            />
          </div>

          <SelectField
            label="Run on:"
            value={data.runOn || "simulator"}
            options={RUN_ON}
            onChange={(value) => handleChange("runOn", value)}
          />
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

QUBONode.displayName = "QUBONode";
