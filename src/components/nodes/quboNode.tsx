import { memo, useEffect, useState } from "react";
import { BlockTitle } from "./experienceLabel";
import { Node } from "reactflow";
import { useStore } from "@/config/store";
import { shallow } from "zustand/shallow";
import { cn } from "@/lib/utils";
import { CircuitLevelButton } from "../utils/circuitLevelButton";
import OutputPort, { useOutputTextHeight } from "../utils/outputPort";
import { AlertCircle } from "lucide-react";
import { GOALS, OPTIMIZERS, QUBO_ALGORITHMS, RUN_ON } from "@/lib/nodeSpecs";
import {
  ALGORITHMS,
  countCouplings,
  parseQubo,
  profileAlgorithms,
  quboError,
  quboHandle,
  quboText,
} from "@/lib/qubo";
import { awareness } from "@/yjs";
import { CountField, InputPort, SelectField } from "./blockFields";
import { MaxIterationsField } from "./maxIterationsField";

const selector = (state: any) => ({
  updateNodeValue: state.updateNodeValue,
  setSelectedNode: state.setSelectedNode,
  nodes: state.nodes,
  edges: state.edges,
});

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

export const QUBONode = memo((node: Node) => {
  const outputTextHeight = useOutputTextHeight();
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
  const algorithm = data.algorithm || "automatic";
  const hasError =
    outputIdentifierError || startsWithDigitError || !!matrixError;
  const profileHasAlgorithm = useStore(
    (state) => profileAlgorithms(state).length > 0,
  );
  const algorithmWarning =
    algorithm === "automatic" && !profileHasAlgorithm
      ? `The domain profile contains none of the algorithms ${ALGORITHMS.map(({ label }) => label).join(", ")}. LEQO selects from all of them.`
      : null;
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
        className="w-[320px] bg-white border border-solid shadow-md relative flex flex-col"
        style={{
          height: 510 + outputTextHeight,
          borderColor:
            remoteHighlightColor ?? (selected ? "#3B82F6" : "#374151"),
          boxShadow: remoteHighlightColor
            ? `0 0 0 3px ${remoteHighlightColor}40, 0 0 12px ${remoteHighlightColor}`
            : undefined,
        }}
      >
        {(hasError || algorithmWarning) && (
          <div
            className={cn(
              "absolute top-2 right-[-40px] group z-20",
              hasError ? "text-red-600" : "text-amber-600",
            )}
          >
            <AlertCircle className="w-5 h-5" />
            <div className="absolute top-5 left-[30px] z-10 bg-white text-xs border border-current px-3 py-2 rounded shadow w-[240px] break-words flex flex-col gap-1">
              {startsWithDigitError && (
                <div>• Identifier starts with a number.</div>
              )}
              {outputIdentifierError && <div>• Identifier is not unique.</div>}
              {matrixError && <div>• {matrixError}</div>}
              {algorithmWarning && <div>• {algorithmWarning}</div>}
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
          <span className="font-semibold leading-none text-black pl-[12px]">
            <BlockTitle label="QUBO Solver" />
          </span>
          <CircuitLevelButton nodeId={id} />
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

          <SelectField
            label="Algorithm:"
            value={algorithm}
            options={QUBO_ALGORITHMS}
            onChange={(value) => handleChange("algorithm", value)}
          />

          {algorithm !== "automatic" && (
            <CountField
              label="Layers:"
              value={Number(data.layers) || 1}
              onChange={(value) => handleChange("layers", value)}
            />
          )}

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

          {algorithm === "automatic" && (
            <SelectField
              label="Run on:"
              value={data.runOn || "simulator"}
              options={RUN_ON}
              onChange={(value) => handleChange("runOn", value)}
            />
          )}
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
