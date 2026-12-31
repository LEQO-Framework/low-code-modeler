import { Handle, Position } from "reactflow";
import { cn } from "@/lib/utils";
import {
  findDuplicateOutputIdentifiersInsideNode,
  isUniqueIdentifier,
} from "../utils/utils";
import { Node } from "reactflow";
import { useEffect, useMemo, useRef } from "react";
import { classicalConstructColor } from "@/constants";
import { AlertCircle } from "lucide-react";
import { portTypeIndex, toTypeArray } from "@/lib/portTypes";
import { useStore } from "@/config/store";
import { useMixedView } from "@/lib/mixedView";
import { outputMeaning } from "@/lib/outputMeaning";

interface OutputPortProps {
  node: Node;
  index?: number;
  handleIndex?: number;
  type: string;
  nodes: Node[];
  outputs: any[];
  setOutputs: (outputs: any[]) => void;
  edges: any[];
  outputIdentifierError: boolean;
  updateNodeValue: (nodeId: string, field: string, value: any) => void;
  setSelectedNode: (node: Node) => void;
  setOutputIdentifierError: (error: boolean) => void;
  sizeError: boolean;
  sizeRequired?: boolean;
  setSizeError: (error: boolean) => void;
  showSizeErrorAlert?: boolean;
  active: boolean;
  /** Renders the port box with a dashed border */
  optional?: boolean;
}

const useShowsOutputText = () => {
  const isExplorer = useStore((state) => state.experienceLevel === "explorer");
  const isMixed = useMixedView();
  return isExplorer || isMixed;
};

/** Extra height that a block needs for the simple explanation of its output. */
export const useOutputTextHeight = () => (useShowsOutputText() ? 40 : 0);

export const isPositiveIntegerSize = (value: string) =>
  value.trim() !== "" && /^\d+$/.test(value.trim()) && Number(value) > 0;

export default function OutputPort({
  node,
  index = 0,
  handleIndex = index,
  type,
  nodes,
  outputs,
  setOutputs,
  edges,
  outputIdentifierError,
  updateNodeValue,
  setSelectedNode,
  setOutputIdentifierError,
  sizeError,
  sizeRequired = false,
  setSizeError,
  showSizeErrorAlert = true,
  active,
  optional = false,
}: OutputPortProps) {
  const isClassical = type === "classical";
  const isAncilla = type === "ancilla";
  const handleId = isClassical
    ? `classicalHandle${node.type}Output${handleIndex}${node.id}`
    : isAncilla
      ? `ancillaHandleOutput${handleIndex}${node.id}`
      : `quantumHandle${node.type}Output${handleIndex}${node.id}`;

  const meaning = useShowsOutputText() ? outputMeaning(node, type) : null;

  // position of this port in node.data.outputTypes
  const typeSlot = portTypeIndex(node, handleId);

  const handleClass = isClassical
    ? "classical-circle-port-out"
    : "circle-port-out";

  const wasBellState = useRef(false);
  const outputIdentifier = outputs[index]?.identifier || "";
  const outputSize = outputs[index]?.size || "";
  const isConnected = edges.some((edge) => edge.sourceHandle === handleId);

  // Re-validate whenever any node changes, not only when this node's identifier
  // is edited. Otherwise a node keeps (or never gets) the "not unique" warning
  // when the identifier of the *other* node involved in the conflict changes.
  // Only the first port validates, since all ports of a node share one error flag.
  useEffect(() => {
    if (index !== 0) return;
    const storeOutputs = nodes.find((n) => n.id === node.id)?.data?.outputs;
    setOutputIdentifierError(
      hasOutputIdentifierError(nodes, node.id, storeOutputs ?? outputs),
    );
  }, [nodes, node.id, outputs, index]);

  // Handle numeric size change and validation
  const handleYChange = (value: string, field: string) => {
    const trimmedValue = value.trim();
    const num = Number(trimmedValue);
    const hasError = trimmedValue !== "" && !isPositiveIntegerSize(value);
    setSizeError(hasError);

    const isCustomNode =
      node.type === "algorithmNode" || node.type === "classicalAlgorithmNode";
    if (!isCustomNode) {
      updateNodeValue(node.id, field, trimmedValue === "" ? "" : num);
      node.data[field] = value;
    }
    setSelectedNode(node);
  };

  // Get input type for classical arithmetic operator
  const getInputType = (inputIndex: number) => {
    const handleId = `classicalHandleOperationInput${inputIndex}${node.id}`;
    const edge = edges.find(
      (e) => e.target === node.id && e.targetHandle === handleId,
    );
    if (!edge) return "any";

    const sourceNode = nodes.find((n) => n.id === edge.source);
    if (!sourceNode) return "any";

    if (sourceNode.type === "measurementNode") return "array";
    if (sourceNode.data?.outputs?.[0]?.value !== undefined)
      return typeof sourceNode.data.outputs[0].value;
    if (sourceNode.type === "dataTypeNode")
      return sourceNode.data?.dataType ?? "any";

    return "any";
  };

  // Determine displayed output type dynamically
  const displayedOutputType = useMemo(() => {
    let outputType = "unknown";

    // Classical Data Type
    if (type === "classical" && node.type === "dataTypeNode") {
      outputType = node.data?.dataType ?? "array";
    }
    // Classical Arithmetic Operator: infer from inputs
    else if (
      type === "classical" &&
      node.data.label?.includes("Arithmetic Operator")
    ) {
      const t0 = getInputType(0);
      const t1 = getInputType(1);

      if (t0 !== "any" && t1 !== "any" && t0 === t1) outputType = t0;
      else if (t0 !== "any") outputType = t0;
      else if (t1 !== "any") outputType = t1;
      else outputType = "any";
    }
    // Other classical operators
    else if (
      type === "classical" &&
      node.data.label?.includes("Bitwise Operator")
    ) {
      outputType = "bit";
    } else if (node.data.label?.includes("Comparison Operator")) {
      outputType = "boolean";
    } else if (node.data.label?.includes("Min & Max Operator")) {
      outputType = "number";
    }
    // Quantum or fallback
    else if (type === "quantum" || type === "ancilla") {
      outputType = "quantum register";
    } else if (
      type === "classical" &&
      (node.type === "algorithmNode" || node.type === "classicalAlgorithmNode")
    ) {
      outputType = "any"; // default value

      if (node?.data?.outputTypes && node.data.outputTypes[typeSlot] != null) {
        outputType = node.data.outputTypes[typeSlot];
      }
    } else if (node.type.startsWith("editable")) {
      outputType = "any";
      const nodeOutputType = node.data?.outputType;
      if (nodeOutputType) {
        if (Array.isArray(nodeOutputType)) {
          // node.data.outputType is an array
          if (index >= 0 && index < nodeOutputType.length) {
            outputType = nodeOutputType[index];
          }
        } else if (typeof nodeOutputType === "string" && index === 0) {
          // node.data.outputType is a string
          outputType = nodeOutputType;
        } else {
          console.log(
            "ERROR: index is",
            index,
            "but node.data.outputType is",
            nodeOutputType,
          );
        }
      }
    } else if (type === "classical") {
      outputType = "array";
    }

    console.log("OUTPUT PORT displayedOutputType", node.id, outputType);

    return outputType;
  }, [node.id, node.data.label, type, edges, nodes]);

  // update outputType if it changes
  useEffect(() => {
    if (node.data.outputTypes?.[typeSlot] !== displayedOutputType) {
      const updatedOutputTypes = toTypeArray(node.data.outputTypes);
      updatedOutputTypes[typeSlot] = displayedOutputType;
      updateNodeValue(
        node.id,
        "outputTypes",
        Array.from(updatedOutputTypes, (t) => t ?? "any"),
      );
      console.log(
        "Updated node outputType in store:",
        node.id,
        displayedOutputType,
      );
    }
  }, [
    displayedOutputType,
    typeSlot,
    node.id,
    node.data.outputTypes,
    updateNodeValue,
  ]);

  useEffect(() => {
    const isNowBellState = node.data.quantumStateName?.includes("Bell State");
    const updatedOutputs = [...outputs];
    if (!updatedOutputs[index])
      updatedOutputs[index] = { identifier: "", size: "" };

    if (isNowBellState) {
      updatedOutputs[index] = {
        ...updatedOutputs[index],
        size: "2",
      };
      setOutputs(updatedOutputs);
      updateNodeValue(node.id, "size", "2");
      updateNodeValue(node.id, "outputs", updatedOutputs);
      node.data.outputs = updatedOutputs;
      setSelectedNode(node);
      wasBellState.current = true;
    } else if (wasBellState.current && node.data.label === "Prepare State") {
      updatedOutputs[index] = {
        ...updatedOutputs[index],
        size: "",
      };
      setOutputs(updatedOutputs);
      updateNodeValue(node.id, "size", "");
      updateNodeValue(node.id, "outputs", updatedOutputs);
      node.data.outputs = updatedOutputs;
      setSelectedNode(node);
      wasBellState.current = false;
    }
  }, [node.data.quantumStateName, index]);

  const rawType = displayedOutputType;
  console.log("raw type", rawType);

  const normalizedType =
    rawType === "String" || rawType === "File"
      ? rawType
      : rawType.toLowerCase();

  return (
    <div className="relative flex items-center justify-end space-x-0 mt-1">
      {showSizeErrorAlert && sizeError && (
        <div className="absolute top-2 right-[-40px] group z-20">
          <AlertCircle className="text-red-600 w-5 h-5" />
          <div className="absolute top-12 left-[20px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap">
            Size must be a positive integer
          </div>
        </div>
      )}
      <div
        className="flex flex-col items-end space-y-1 relative p-2"
        style={{
          backgroundColor: isClassical
            ? classicalConstructColor
            : isAncilla
              ? "rgba(137, 218, 131, 0.2)"
              : "rgba(105, 145, 210, 0.2)",
          width: "180px",
          borderRadius: isClassical ? "16px" : "0px",
          ...(optional && { border: "1px dashed #6b7280" }),
        }}
      >
        <div className="w-full flex justify-between items-center">
          <span className="text-left text-sm text-black font-semibold">
            Output:
          </span>
          <span className="text-[10px] text-gray-600">
            type: {normalizedType}
          </span>
        </div>
        {meaning && (
          <p
            className="w-full text-left text-[11px] leading-[14px] text-gray-700 [text-wrap:balance]"
            data-testid="output-meaning"
          >
            {meaning}
          </p>
        )}

        <div className="flex items-center justify-between w-full space-x-2">
          <label className="text-sm text-black" style={{ paddingLeft: "15px" }}>
            Identifier
          </label>
          <input
            type="text"
            className={`p-1 text-sm text-black opacity-75 w-20 text-center rounded-full border ${
              outputIdentifierError
                ? "bg-red-500 border-red-500"
                : isClassical
                  ? "bg-white border-orange-500"
                  : isAncilla
                    ? "bg-white border-green-500"
                    : "bg-white border-blue-500"
            }`}
            value={outputIdentifier}
            onChange={(e) => {
              const nextValue = e.target.value;
              const updatedOutputs = [...outputs];

              if (!updatedOutputs[index]) {
                updatedOutputs[index] = {
                  identifier: "",
                  size: "",
                };
              }

              updatedOutputs[index] = {
                ...updatedOutputs[index],
                identifier: nextValue,
                type: isClassical ? "classical" : "quantum",
              };

              // Sync states locally and over global Zustand store room pipeline
              setOutputs(updatedOutputs);
              updateNodeValue(node.id, "outputs", updatedOutputs);
              node.data.outputs = updatedOutputs;
              setSelectedNode(node);

              // Perform logic validation rules
              handleOutputIdentifierChange({
                e,
                node,
                nodes,
                updateNodeValue,
                setSelectedNode,
                setOutputIdentifierError,
              });
            }}
          />
        </div>

        <div className="flex items-center justify-between w-full space-x-2">
          <label className="text-sm text-black" style={{ paddingLeft: "15px" }}>
            Size
          </label>
          <input
            type="text"
            className={`p-1 text-sm text-black opacity-75 w-20 text-center rounded-full border ${
              sizeError
                ? "bg-red-500 border-red-500"
                : isClassical
                  ? `bg-white border-orange-500 ${sizeRequired ? "" : "border-dashed"}`
                  : isAncilla
                    ? `bg-white border-green-500 ${sizeRequired ? "" : "border-dashed"}`
                    : `bg-white border-blue-500 ${sizeRequired ? "" : "border-dashed"}`
            }`}
            value={
              node.data.quantumStateName?.includes("Bell State")
                ? "2"
                : outputSize || node.data.outputs?.[index]?.size || ""
            }
            readOnly={node.data.quantumStateName?.includes("Bell State")}
            onChange={(e) => {
              const nextSizeValue = e.target.value;
              const updatedOutputs = [...outputs];

              if (!updatedOutputs[index]) {
                updatedOutputs[index] = {
                  identifier: "",
                  size: "",
                };
              }

              updatedOutputs[index] = {
                ...updatedOutputs[index],
                size: nextSizeValue,
              };

              // Run size constraints handler validation
              handleYChange(nextSizeValue, "size");

              // Sync states and push updates across CRDT network layer
              setOutputs(updatedOutputs);
              updateNodeValue(node.id, "outputs", updatedOutputs);
              node.data.outputs = updatedOutputs;
              setSelectedNode(node);
            }}
          />
        </div>
      </div>

      {node.type !== "dataTypeNode" && (
        <Handle
          type="source"
          id={handleId}
          position={Position.Right}
          className={cn(
            "z-10",
            handleClass,
            "top-1/2 -translate-y-1/2",
            isClassical
              ? "!bg-orange-300 !border-black"
              : isAncilla
                ? "!bg-green-100 !border-black rotate-45"
                : "!bg-blue-300 !border-black",
            active || isConnected
              ? `border-solid ${
                  isClassical
                    ? "!bg-orange-300 !border-black"
                    : isAncilla
                      ? "!bg-green-100 !border-black rotate-45"
                      : "!bg-blue-300 !border-black"
                }`
              : "!bg-gray-200 !border-dashed !border-gray-500",
          )}
          // a classical value can be used several times; a quantum state cannot be
          // copied (no-cloning), so quantum and ancilla outputs take one connection
          isConnectable={
            isClassical ||
            edges.filter((edge) => edge.sourceHandle === handleId).length < 1
          }
          isConnectableEnd={false}
        />
      )}
    </div>
  );
}

/**
 * True if one of the node's output identifiers starts with a digit, is used by
 * another node, or occurs twice within the node. Same rules as
 * handleOutputIdentifierChange, but evaluated for the current state of all nodes.
 */
export function hasOutputIdentifierError(
  nodes: Node[],
  nodeId: string,
  outputs: any[],
): boolean {
  const currentNode = nodes.find((n) => n.id === nodeId);
  const identifiers = new Set<string>(
    [
      currentNode?.data?.outputIdentifier,
      ...(outputs ?? []).map((output) => output?.identifier),
    ].filter((id): id is string => typeof id === "string" && id !== ""),
  );

  for (const identifier of identifiers) {
    if (
      /^\d/.test(identifier) ||
      !isUniqueIdentifier(nodes, identifier, nodeId) ||
      findDuplicateOutputIdentifiersInsideNode(nodes, currentNode, identifier)
    ) {
      return true;
    }
  }
  return false;
}

export function handleOutputIdentifierChange({
  e,
  node,
  nodes,
  updateNodeValue,
  setSelectedNode,
  setOutputIdentifierError,
}: {
  e: React.ChangeEvent<HTMLInputElement>;
  node: Node;
  nodes: Node[];
  updateNodeValue: (nodeId: string, field: string, value: string) => void;
  setSelectedNode: (node: Node) => void;
  setOutputIdentifierError: (error: boolean) => void;
}) {
  const value = e.target.value;
  // update the store first: it snapshots the previous state for undo
  updateNodeValue(node.id, "outputIdentifier", value);
  node.data["outputIdentifier"] = value;
  const selectedNode = nodes.find((n) => n.id === node.id);

  if (
    /^\d/.test(value) ||
    !isUniqueIdentifier(nodes, value, node.id) ||
    findDuplicateOutputIdentifiersInsideNode(nodes, selectedNode, value)
  ) {
    setOutputIdentifierError(true);
  } else {
    setOutputIdentifierError(false);
  }

  setSelectedNode(node);
}
