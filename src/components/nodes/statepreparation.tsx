import { appendHistory, useStore } from "@/config/store";
import {
  BlockTitle,
  ExperienceLabel,
  useExperienceOption,
} from "./experienceLabel";
import { beginnerName } from "@/lib/explorer";
import { cn } from "@/lib/utils";
import { memo, useEffect, useState } from "react";
import {
  Edge,
  Handle,
  Node,
  Position,
  useReactFlow,
  useUpdateNodeInternals,
} from "reactflow";
import { shallow } from "zustand/shallow";
import OutputPort, { useOutputTextHeight } from "../utils/outputPort";
import { isPositiveIntegerSize } from "../utils/outputPort";
import {
  classicalConstructColor,
  DataTypeNode,
  quantumConstructColor,
} from "@/constants";
import { AlertCircle } from "lucide-react";
import { findDuplicateOutputIdentifiers } from "../utils/utils";
import { useMixedView } from "@/lib/mixedView";
import { awareness } from "@/yjs";
import { expansionFor, isBasisEncoding } from "@/lib/statePreparationGroups";
import { expandStatePreparation } from "@/lib/circuitLevel";
import {
  maxErrorField,
  maxErrorHint,
  maxErrorProblem,
  maxErrorText,
  numbersOf,
} from "@/lib/encodingError";
import {
  isMatrixEncoding,
  matrixRegisterHandle,
  timeProblem,
  timeText,
} from "@/lib/matrixEncoding";

const selector = (state: {
  selectedNode: Node | null;
  edges: Edge[];
  nodes: Node[];
  compact: boolean;
  completionGuaranteed: boolean;
  updateNodeValue: (nodeId: string, field: string, nodeVal: any) => void;
  setNodes: (node: Node) => void;
  setSelectedNode: (node: Node) => void;
  setTypeError: (message: string) => void;
  experienceLevel: string;
}) => ({
  selectedNode: state.selectedNode,
  edges: state.edges,
  nodes: state.nodes,
  completionGuaranteed: state.completionGuaranteed,
  compact: state.compact,
  setNodes: state.setNodes,
  updateNodeValue: state.updateNodeValue,
  setSelectedNode: state.setSelectedNode,
  setTypeError: state.setTypeError,
  experienceLevel: state.experienceLevel,
});

/** Encodings with one more field, which leaves no room for the text of the output. */
const WITH_MAX_ERROR = [
  "Basis Encoding",
  "Amplitude Encoding",
  "Schmidt Decomposition",
];

export const StatePreparationNode = memo((node: Node) => {
  console.log("StatePreparation Node Beginning to exist");

  // the state the dropdown shows if the model does not name one
  const quantumStateName = node.data.quantumStateName || "Bell State φ+";
  const [showingChildren] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [missingSizeError, setMissingSizeError] = useState(false);
  const [outputs, setOutputs] = useState(node.data.outputs || []);
  const [outputIdentifierError, setOutputIdentifierError] = useState(false);
  const [encodingType, setEncodingType] = useState("Basis Encoding");
  const [mounted, setMounted] = useState(false);
  const [startsWithDigitError, setStartsWithDigitError] = useState(false);

  const mixedView = useMixedView();
  const outputTextHeight = useOutputTextHeight();

  const optionText = useExperienceOption();
  const titleFor = (label: string) =>
    optionText(label, beginnerName(label) ?? label);

  // Mapping die einzelnen Quantum States im Prepare State Dropdown
  const quantumStateLabelMap: Record<string, string> = {
    "Bell State φ+": "Entangled Pair, Same Results (φ+)",
    "Bell State φ-": "Entangled Pair, Same Results (φ-)",
    "Bell State ψ+": "Entangled Pair, Opposite Results (ψ+)",
    "Bell State ψ-": "Entangled Pair, Opposite Results (ψ-)",
    "Custom State": "My Own State",
    GHZ: "All 0 or All 1 (GHZ)",
    "Uniform Superposition": "Start with All Values",
    "W-State": "Exactly One 1 (W)",
  };

  const encoding = node.data.encodingType
    ? node.data.encodingType.charAt(0).toUpperCase() +
      node.data.encodingType.slice(1)
    : "";

  const icon = encoding.includes("Basis")
    ? "basisEncodingIcon.png"
    : encoding.includes("Angle")
      ? "angleEncodingIcon.png"
      : encoding.includes("Amplitude")
        ? "amplitudeEncodingIcon.png"
        : encoding.includes("Custom")
          ? "customEncodingIcon.png"
          : encoding.includes("Matrix")
            ? "matrixEncodingIcon.png"
            : encoding.includes("Schmidt")
              ? "schmidtDecompositionIcon.png"
              : "encodeValueIcon.png";

  const {
    updateNodeValue,
    setSelectedNode,
    setTypeError,
    edges,
    nodes,
    compact,
    experienceLevel,
  } = useStore(selector, shallow);

  const updateNodeInternals = useUpdateNodeInternals();
  const reactFlow = useReactFlow();

  const errorField = maxErrorField(node.data);
  const maxErrorMessage = maxErrorProblem(node.data);
  const isMatrix = isMatrixEncoding(node.data);
  const timeMessage = timeProblem(node.data);
  const showTimeNote =
    isMatrix && (experienceLevel === "explorer" || mixedView);
  const isRegisterConnected = edges.some(
    (e) => e.targetHandle === matrixRegisterHandle(node.id),
  );
  const matrixInput = node.data.inputs?.find((input) =>
    input.targetHandle?.startsWith("classicalHandle"),
  );
  const inputNumbers = edges
    .filter((e) => errorField && e.target === node.id)
    .flatMap((e) => {
      const source = nodes.find((n) => n.id === e.source);
      return source?.type === DataTypeNode ? numbersOf(source.data.value) : [];
    });

  // A prepared state (Bell, GHZ, uniform superposition, or one collapsed from a
  // recognized group) or a basis encoding can be shown as its circuit: a group with only
  // the qubit and gate nodes that prepare it (no classical Number block).
  const expandCircuit =
    node.data.label === "Prepare State" || isBasisEncoding(node.data)
      ? expansionFor(node, nodes, edges)
      : null;
  const expandToCircuit = () => {
    const currentNodes = reactFlow.getNodes();
    const currentEdges = reactFlow.getEdges();
    const self = currentNodes.find((n) => n.id === node.id);
    if (!self) return;
    const result = expandStatePreparation(self, currentNodes, currentEdges);
    if (typeof result === "string") return;
    // keep the compact version in the undo history
    useStore.setState((state: any) => ({
      ...appendHistory(state.history, state.historyIndex, {
        nodes: structuredClone(currentNodes),
        edges: structuredClone(currentEdges),
      }),
      redoStack: [],
    }));
    setSelectedNode(null);
    reactFlow.setNodes(result.nodes);
    reactFlow.setEdges(result.edges);
  };

  const handleStateChange = (e, field) => {
    const value = e.target.value;

    if (field === "encodingType") {
      setEncodingType(value);
    }

    node.data[field] = value;
    updateNodeValue(node.id, field, value);
    setSelectedNode(node);
    updateNodeInternals(node.id);
  };

  useEffect(() => {
    if (node.data.label === "Encode Value") {
      if (node.data.encodingType !== null && !mounted) {
        updateNodeValue(node.id, "encodingType", node.data.encodingType);
      } else {
        if (node.data.label === "Basis Encoding") {
          updateNodeValue(node.id, "encodingType", node.data.label);
        } else if (node.data.label === "Angle Encoding") {
          updateNodeValue(node.id, "encodingType", node.data.label);
        } else if (node.data.label === "Amplitude Encoding") {
          updateNodeValue(node.id, "encodingType", node.data.label);
        } else if (node.data.label === "Custom Encoding") {
          updateNodeValue(node.id, "encodingType", node.data.label);
        } else if (node.data.label === "Schmidt Decomposition") {
          updateNodeValue(node.id, "encodingType", node.data.label);
        } else if (node.data.label === "Matrix Encoding") {
          updateNodeValue(node.id, "encodingType", node.data.label);
        } else {
          updateNodeValue(node.id, "encodingType", encodingType);
        }
      }
    } else if (
      node.data.label === "Prepare State" &&
      !node.data.quantumStateName
    ) {
      // the output port then also fills in the size of the Bell state
      updateNodeValue(node.id, "quantumStateName", quantumStateName);
    }

    updateNodeInternals(node.id);
    setMounted(true);
  }, []);

  /*
   * Size validation.
   *
   * Generic rule:
   * - non-empty size must be a positive integer
   *
   * State-specific rules:
   * - GHZ / W-State: size >= 3
   * - Uniform Superposition / Custom State: size >= 1
   * - Prepare State without a size: required
   *
   * Bell State automatic sizing is intentionally preserved:
   * for Bell states no local size error is generated here.
   */
  useEffect(() => {
    const value = String(node.data.size ?? "");
    const trimmedValue = value.trim();
    const num = Number(value);

    const hasInvalidSize = trimmedValue !== "" && !isPositiveIntegerSize(value);

    if (node.data.label === "Prepare State" && trimmedValue === "") {
      setMissingSizeError(true);
      setSizeError(false);
      return;
    }

    if (quantumStateName === "GHZ" || quantumStateName === "W-State") {
      const isInvalid = trimmedValue === "" || hasInvalidSize || num < 3;

      setSizeError(isInvalid);
      setMissingSizeError(false);
      return;
    }

    if (
      quantumStateName === "Uniform Superposition" ||
      quantumStateName === "Custom State"
    ) {
      const isInvalid = trimmedValue === "" || hasInvalidSize || num < 1;

      setSizeError(isInvalid);
      setMissingSizeError(false);
      return;
    }

    // Bell State and other automatically determined sizes keep
    // their existing behavior. Only explicitly invalid values
    // should show the generic validation error.
    setSizeError(hasInvalidSize);
    setMissingSizeError(false);
  }, [quantumStateName, node.data.size, node.data.label]);

  useEffect(() => {
    const encoding = node.data.encodingType;

    const isArrayOnly =
      encoding !== "Basis Encoding" && encoding !== "Custom Encoding";

    if (!isArrayOnly) return;

    const edge = edges.find(
      (e) =>
        e.target === node.id &&
        e.targetHandle === `classicalHandleStatePreparationInput0${node.id}`,
    );

    if (!edge) return;

    const sourceNode = nodes.find((n) => n.id === edge.source);
    if (!sourceNode) return;

    const rawIndex = sourceNode.data.outputs?.findIndex(
      (o: any) =>
        o.id === edge.sourceHandle || o.identifier === edge.sourceHandle,
    );

    const outputIndex =
      rawIndex !== undefined && rawIndex !== -1 ? rawIndex : 0;

    const sourceType =
      sourceNode.data.outputTypes?.[outputIndex]?.toLowerCase();
    console.log("SOURCE TYPE", sourceType);
    console.log("SOURCE NODE", sourceNode);
    console.log("output Index", outputIndex);

    if (sourceType !== "array") {
      useStore.getState().onEdgesChange([{ id: edge.id, type: "remove" }]);
      const errorMsg =
        sourceType == null
          ? "Source does not have a type, your diagram is probably broken, connection removed"
          : `Type mismatch: ${sourceType} -> array, connection removed`;
      console.error(errorMsg);
      setTypeError(errorMsg);
    }
  }, [node.data.encodingType]);

  useEffect(() => {
    const identifier = node.data.outputIdentifier;
    const duplicates = findDuplicateOutputIdentifiers(nodes, node.id);
    const isDuplicate = duplicates.has(identifier);

    const startsWithDigit = /^\d/.test(identifier);
    if ((isDuplicate && identifier !== "") !== outputIdentifierError) {
      setOutputIdentifierError(isDuplicate && identifier !== "");
    }
    if (startsWithDigit) {
      setStartsWithDigitError(true);
    } else {
      setStartsWithDigitError(false);
    }
    if (!node.data.encodingType && node.data.label === "Basis Encoding") {
      updateNodeValue(node.id, "encodingType", node.data.label);
    }
    if (!node.data.encodingType && node.data.label === "Custom Encoding") {
      updateNodeValue(node.id, "encodingType", node.data.label);
    }
    if (!node.data.encodingType && node.data.label === "Angle Encoding") {
      updateNodeValue(node.id, "encodingType", node.data.label);
    }
    if (!node.data.encodingType && node.data.label === "Amplitude Encoding") {
      updateNodeValue(node.id, "encodingType", node.data.label);
    }
    if (!node.data.encodingType && node.data.label === "Matrix Encoding") {
      updateNodeValue(node.id, "encodingType", node.data.label);
    }
    if (
      !node.data.encodingType &&
      node.data.label === "Schmidt Decomposition"
    ) {
      updateNodeValue(node.id, "encodingType", node.data.label);
    }
    if (!node.data.encodingType && node.data.label === "Encode Value") {
      updateNodeValue(node.id, "encodingType", encodingType);
    }
    if (!node.data.quantumStateName && node.data.label === "Prepare State") {
      updateNodeValue(node.id, "quantumStateName", quantumStateName);
    }
    if (
      (node.data.encodingType === "Basis Encoding" ||
        node.data.encodingType === "Angle Encoding") &&
      encodingType !== "Angle Encoding" &&
      encodingType !== "Basis Encoding"
    ) {
      setEncodingType(node.data.encodingType);
      updateNodeInternals(node.id);
    }
  }, [node.data.outputIdentifier, node.id]);

  useEffect(() => {
    updateNodeInternals(node.id);
  }, [compact]);

  // Only matrix encoding has a port for a register.
  useEffect(() => {
    if (isMatrix) return;
    const edge = edges.find(
      (e) =>
        e.target === node.id &&
        e.targetHandle === matrixRegisterHandle(node.id),
    );
    if (edge) {
      useStore.getState().onEdgesChange([{ id: edge.id, type: "remove" }]);
    }
  }, [isMatrix]);

  useEffect(() => {
    updateNodeInternals(node.id);
  }, [node.data.encodingType]);

  const { data, selected } = node;
  const id = node.id;

  const baseHeight =
    data.label === "Prepare State"
      ? 370
      : (data.label === "Encode Value" ? 450 : 350) +
        (isMatrix ? 30 : 0) +
        (showTimeNote ? 20 : 0) +
        (isMatrix || WITH_MAX_ERROR.includes(data.label)
          ? outputTextHeight
          : 0);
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

  const getDropdownLabel = (pioneerLabel: string) =>
    optionText(
      pioneerLabel,
      quantumStateLabelMap[pioneerLabel] || pioneerLabel,
    );

  return (
    <div
      className="grand-parent"
      style={{
        width: showingChildren ? 360 : 320,
        height: baseHeight,
      }}
    >
      <div className="grand-parent">
        <div
          className={cn(
            "w-[320px] bg-white border border-solid shadow-md",
            mixedView && "border-purple-400",
          )}
          style={{
            height: [
              "Encode Value",
              "Custom Encoding",
              "Basis Encoding",
              "Angle Encoding",
              "Amplitude Encoding",
              "Matrix Encoding",
              "Schmidt Decomposition",
            ].includes(data.label)
              ? `${baseHeight}px`
              : "370px",
            borderColor: remoteHighlightColor
              ? remoteHighlightColor
              : selected
                ? "#3B82F6"
                : "#374151",
            boxShadow: remoteHighlightColor
              ? `0 0 0 3px ${remoteHighlightColor}40, 0 0 12px ${remoteHighlightColor}`
              : undefined,
          }}
        >
          {outputIdentifierError && (
            <div className="absolute top-2 right-[-40px] group z-20">
              <AlertCircle className="text-red-600 w-5 h-5" />
              <div className="absolute top-5 left-[30px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap">
                Identifier is not unique.
              </div>
            </div>
          )}

          {startsWithDigitError && (
            <div className="absolute top-2 right-[-40px] group z-20">
              <AlertCircle className="text-red-600 w-5 h-5" />
              <div
                className="absolute left-[30px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap"
                style={{
                  top: !outputIdentifierError ? "35px" : "50px",
                }}
              >
                Identifier starts with a number.
              </div>
            </div>
          )}

          {node.data.size !== "" && sizeError && (
            <div className="absolute top-2 right-[-40px] group z-20">
              <AlertCircle className="text-red-600 w-5 h-5" />
              <div
                className="absolute left-[30px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap"
                style={{
                  top: !(outputIdentifierError || startsWithDigitError)
                    ? "35px"
                    : "80px",
                }}
              >
                {node.data.label === "Prepare State" &&
                (quantumStateName === "GHZ" || quantumStateName === "W-State")
                  ? "Size must be at least 3."
                  : node.data.label === "Prepare State" &&
                      (quantumStateName === "Uniform Superposition" ||
                        quantumStateName === "Custom State")
                    ? "Size must be at least 1."
                    : "Size must be a positive integer"}
              </div>
            </div>
          )}
          {(node.data.size === "" || missingSizeError) &&
            node.data.label === "Prepare State" && (
              <div className="absolute top-2 right-[-40px] group z-20">
                <AlertCircle className="text-red-600 w-5 h-5" />
                <div
                  className="absolute left-[30px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap"
                  style={{
                    top: !(outputIdentifierError || startsWithDigitError)
                      ? "35px"
                      : "80px",
                  }}
                >
                  Size is required.
                </div>
              </div>
            )}

          {(maxErrorMessage || timeMessage) && (
            <div className="absolute top-2 right-[-40px] group z-20">
              <AlertCircle className="text-red-600 w-5 h-5" />
              <div
                className="absolute left-[30px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap"
                style={{
                  top: !(
                    outputIdentifierError ||
                    startsWithDigitError ||
                    sizeError
                  )
                    ? "35px"
                    : "110px",
                }}
              >
                {maxErrorMessage || timeMessage}
              </div>
            </div>
          )}

          <div className="w-full flex items-center" style={{ height: "52px" }}>
            {node.data.implementation && (
              <img
                src="implementation-icon.png"
                alt="Custom Icon"
                className="absolute -top-4 -right-4 w-8 h-8"
              />
            )}
            <div
              className="w-full bg-blue-300 py-1 px-2 flex items-center"
              style={{ height: "inherit" }}
            >
              {[
                "Prepare State",
                "Encode Value",
                "Basis Encoding",
                "Custom Encoding",
                "Angle Encoding",
                "Amplitude Encoding",
                "Matrix Encoding",
                "Schmidt Decomposition",
              ].includes(data.label) && (
                <img
                  src={icon}
                  alt={`${data.label} icon`}
                  className={
                    data.label === "Prepare State"
                      ? "w-[45px] h-[45px] object-contain flex-shrink-0"
                      : data.label === "Amplitude Encoding"
                        ? "w-[42px] h-[42px] object-contain flex-shrink-0"
                        : "w-[40px] h-[40px] object-contain flex-shrink-0"
                  }
                />
              )}

              <div className="h-full w-[1px] bg-black mx-2" />

              <div className="flex flex-col justify-center pl-2 leading-tight select-none">
                <div className="flex flex-col justify-center pl-2 leading-tight select-none">
                  <span className="font-semibold text-sm">
                    <BlockTitle label={data.label} />
                  </span>
                </div>
              </div>

              {expandCircuit && (
                <button
                  onClick={expandToCircuit}
                  disabled={typeof expandCircuit === "string"}
                  className="nodrag flex-shrink-0 ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full border border-blue-700 text-blue-900 bg-white/70 hover:bg-white transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
                  title={
                    typeof expandCircuit === "string"
                      ? expandCircuit
                      : `Show the circuit-level model of ${expandCircuit.state.label}: a group with only the qubits and gates. Collapse the group to get the compact blocks back.`
                  }
                >
                  ▸ Circuit
                </button>
              )}
            </div>
          </div>

          {!showingChildren && (
            <div className="px-3 py-1 mb-1">
              {node.data.label === "Encode Value" && (
                <>
                  <label className="text-sm text-black">Encoding Type:</label>
                  <select
                    className="w-full p-1 mt-1 bg-white rounded-full text-center text-sm text-black border-2 border-blue-300 rounded"
                    value={node.data.encodingType || encodingType}
                    style={{
                      visibility: showingChildren ? "hidden" : "visible",
                    }}
                    onChange={(e) => handleStateChange(e, "encodingType")}
                  >
                    {/* same values as ENCODINGS in backend.ts */}
                    <option value="Basis Encoding">
                      {titleFor("Basis Encoding")}
                    </option>
                    <option value="Amplitude Encoding">
                      {titleFor("Amplitude Encoding")}
                    </option>
                    <option value="Angle Encoding">
                      {titleFor("Angle Encoding")}
                    </option>
                    <option value="Custom Encoding">
                      {titleFor("Custom Encoding")}
                    </option>
                    <option value="Matrix Encoding">
                      {titleFor("Matrix Encoding")}
                    </option>
                    <option value="Schmidt Decomposition">
                      {titleFor("Schmidt Decomposition")}
                    </option>
                  </select>
                </>
              )}

              {errorField && (
                <>
                  <label className="text-sm text-black block mt-2">
                    Max Error:
                  </label>
                  <input
                    className={cn(
                      "w-full p-1 mt-1 text-sm text-center text-black border-2 rounded-full",
                      maxErrorMessage ? "border-red-500" : "border-blue-300",
                    )}
                    type="text"
                    id="maxError"
                    value={node.data[errorField] ?? maxErrorText(node.data)}
                    onChange={(e) => handleStateChange(e, errorField)}
                    placeholder={
                      errorField === "maxError" ? "e.g. 0.005" : "e.g. 0.05"
                    }
                  />
                  <p className="text-xs text-gray-600 text-center mt-1 min-h-8">
                    {!maxErrorMessage && maxErrorHint(node.data, inputNumbers)}
                  </p>
                </>
              )}

              {isMatrix && (
                <>
                  <label className="text-sm text-black block mt-2">
                    <ExperienceLabel
                      expert="Time (t):"
                      beginner="How Long the Matrix Acts (t):"
                    />
                  </label>
                  <input
                    className={cn(
                      "w-full p-1 mt-1 text-sm text-center text-black border-2 rounded-full",
                      timeMessage ? "border-red-500" : "border-blue-300",
                    )}
                    type="text"
                    id="time"
                    value={node.data.time ?? timeText(node.data)}
                    onChange={(e) => handleStateChange(e, "time")}
                    placeholder="e.g. 0.1"
                  />
                  {showTimeNote && (
                    <p className="text-xs text-gray-600 text-center mt-1">
                      No unit, usually small, e.g. 0.1
                    </p>
                  )}
                </>
              )}

              {node.data.label === "Prepare State" && (
                <>
                  <label
                    className="text-sm text-black"
                    style={{
                      visibility: showingChildren ? "hidden" : "visible",
                    }}
                  >
                    <ExperienceLabel
                      expert="Quantum State Name:"
                      beginner="Start State:"
                    />
                  </label>

                  <select
                    style={{
                      visibility: showingChildren ? "hidden" : "visible",
                    }}
                    className={cn(
                      "w-full p-1 mt-1 bg-white text-center text-black border-2 border-blue-300 rounded-md",
                      mixedView ? "text-xs" : "text-sm",
                    )}
                    value={quantumStateName}
                    onChange={(e) => handleStateChange(e, "quantumStateName")}
                  >
                    <option value="Bell State φ+">
                      {getDropdownLabel("Bell State φ+")}
                    </option>
                    <option value="Bell State φ-">
                      {getDropdownLabel("Bell State φ-")}
                    </option>
                    <option value="Bell State ψ+">
                      {getDropdownLabel("Bell State ψ+")}
                    </option>
                    <option value="Bell State ψ-">
                      {getDropdownLabel("Bell State ψ-")}
                    </option>
                    <option value="Custom State">
                      {getDropdownLabel("Custom State")}
                    </option>
                    <option value="GHZ">{getDropdownLabel("GHZ")}</option>
                    <option value="Uniform Superposition">
                      {getDropdownLabel("Uniform Superposition")}
                    </option>
                    <option value="W-State">
                      {getDropdownLabel("W-State")}
                    </option>
                  </select>
                </>
              )}
            </div>
          )}

          <div className="custom-node-port-in mb-3 mt-2">
            <div className="relative flex flex-col overflow-visible">
              {(node.data.label === "Encode Value" ||
                node.data.label === "Basis Encoding" ||
                node.data.label === "Custom Encoding" ||
                node.data.label === "Angle Encoding" ||
                node.data.label === "Amplitude Encoding" ||
                node.data.label === "Matrix Encoding" ||
                node.data.label === "Schmidt Decomposition") && (
                <div
                  className="relative p-2 mb-1"
                  style={{
                    backgroundColor: classicalConstructColor,
                    width: "120px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    borderTopRightRadius: "20px",
                    borderBottomRightRadius: "20px",
                  }}
                >
                  <Handle
                    type="target"
                    id={`classicalHandleStatePreparationInput0${node.id}`}
                    position={Position.Left}
                    className="z-10 classical-circle-port-operation !bg-orange-300 !border-black -left-[8px]"
                    style={{
                      top: "50%",
                      transform: "translateY(-50%)",
                    }}
                  />
                  <div className="flex flex-col items-center w-full leading-tight">
                    <span className="text-black text-sm">
                      {isMatrix
                        ? matrixInput?.outputIdentifier || "Matrix"
                        : node.data.inputs[0]?.outputIdentifier || "Value"}
                    </span>
                    <span className="text-[10px] text-gray-600">
                      type: {node.data.inputTypes[0]?.toLowerCase() ?? "number"}
                    </span>
                  </div>
                </div>
              )}
              {isMatrix && (
                <div
                  className="relative p-2 mb-1"
                  style={{
                    backgroundColor: quantumConstructColor,
                    width: "120px",
                    border: "1px dashed #6b7280",
                    borderLeft: "none",
                  }}
                >
                  <Handle
                    type="target"
                    id={matrixRegisterHandle(node.id)}
                    position={Position.Left}
                    className={cn(
                      "z-10 circle-port-op -left-[8px]",
                      isRegisterConnected
                        ? "!bg-blue-300 !border-black"
                        : "!bg-gray-200 !border-dashed !border-gray-500",
                    )}
                    style={{ top: "50%", transform: "translateY(-50%)" }}
                  />
                  <div className="flex flex-col items-center w-full leading-tight">
                    <span className="text-black text-sm">
                      {mixedView ? (
                        <span className="text-xs">Qubits / Register</span>
                      ) : (
                        <ExperienceLabel expert="Register" beginner="Qubits" />
                      )}
                    </span>
                    <span className="text-[10px] text-gray-600">
                      type: quantum register
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="custom-node-port-out">
            <>
              {node.data.label === "Prepare State" && (
                <OutputPort
                  node={node}
                  index={0}
                  type={"quantum"}
                  sizeRequired={true}
                  nodes={nodes}
                  outputs={outputs}
                  setOutputs={setOutputs}
                  edges={edges}
                  sizeError={sizeError || missingSizeError}
                  showSizeErrorAlert={false}
                  outputIdentifierError={
                    outputIdentifierError || startsWithDigitError
                  }
                  updateNodeValue={updateNodeValue}
                  setOutputIdentifierError={setOutputIdentifierError}
                  setSizeError={setSizeError}
                  setSelectedNode={setSelectedNode}
                  active={true}
                />
              )}
              {(node.data.label === "Encode Value" ||
                node.data.label === "Custom Encoding" ||
                node.data.label === "Basis Encoding" ||
                node.data.label === "Amplitude Encoding" ||
                node.data.label === "Angle Encoding" ||
                node.data.label === "Matrix Encoding" ||
                node.data.label === "Schmidt Decomposition") && (
                <OutputPort
                  node={node}
                  index={0}
                  type={"quantum"}
                  nodes={nodes}
                  outputs={outputs}
                  setOutputs={setOutputs}
                  edges={edges}
                  sizeError={sizeError}
                  showSizeErrorAlert={false}
                  outputIdentifierError={
                    outputIdentifierError || startsWithDigitError
                  }
                  updateNodeValue={updateNodeValue}
                  setOutputIdentifierError={setOutputIdentifierError}
                  setSizeError={setSizeError}
                  setSelectedNode={setSelectedNode}
                  active={true}
                />
              )}
            </>
          </div>
        </div>
      </div>
    </div>
  );
});

StatePreparationNode.displayName = "StatePreparationNode";
