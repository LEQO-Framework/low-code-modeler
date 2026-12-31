import { measurementBasisError } from "@/backend";
import { BlockTitle, ExperienceLabel } from "./experienceLabel";
import { useStore } from "@/config/store";
import React, { memo, useState, useRef, useEffect } from "react";
import { Edge, Handle, Node, Position } from "reactflow";
import { shallow } from "zustand/shallow";
import OutputPort, { useOutputTextHeight } from "../utils/outputPort";
import { useMixedView } from "@/lib/mixedView";
import { AlertCircle } from "lucide-react";
import {
  findDuplicateOutputIdentifiers,
  findDuplicateOutputIdentifiersInsideNode,
} from "../utils/utils";
import { awareness } from "@/yjs";

const selector = (state: {
  selectedNode: Node | null;
  edges: Edge[];
  nodes: Node[];
  updateNodeValue: (nodeId: string, field: string, nodeVal: any) => void;
  setNodes: (node: Node) => void;
  setSelectedNode: (node: Node) => void;
}) => ({
  selectedNode: state.selectedNode,
  edges: state.edges,
  nodes: state.nodes,
  setNodes: state.setNodes,
  updateNodeValue: state.updateNodeValue,
  setSelectedNode: state.setSelectedNode,
});

export const MeasurementNode = memo((node: Node) => {
  const { data, selected } = node;
  const { edges, nodes, updateNodeValue, setSelectedNode } =
    useStore(selector, shallow);
  const [classicalOutputIdentifierError, setClassicalOutputIdentifierError] =
    useState(false);
  const [outputIdentifierError, setOutputIdentifierError] = useState(false);
  const [outputIdentifier] = useState("");
  const [sizeError, setSizeError] = useState(false);
  const [classicalSizeError, setClassicalSizeError] = useState(false);
  const [outputs, setOutputs] = useState(data.outputs || []);
  const [error, setError] = useState(false);
  const [indices, setIndices] = useState("");
  const [startsWithDigitError] = useState(false);

  const xRef = useRef(null);

  const outputTextHeight = useOutputTextHeight();
  // the labels with both terms need two lines
  const mixedView = useMixedView();
  const baseHeight = 400 + outputTextHeight + (mixedView ? 16 : 0);
  const extraHeightPerVariable = 40;
  const dynamicHeight = baseHeight + extraHeightPerVariable;
  console.log(dynamicHeight);

  useEffect(() => {
    const identifier = node.data.outputIdentifier;
    console.log(nodes);
    const selectedNode = nodes.find((n) => n.id === node.id);
    const duplicates = findDuplicateOutputIdentifiers(nodes, node.id);
    let isDuplicate = duplicates.has(identifier);
    const startsWithDigit = /^\d/.test(outputIdentifier);
    setIndices(node.data.indices);

    isDuplicate =
      isDuplicate ||
      findDuplicateOutputIdentifiersInsideNode(
        nodes,
        selectedNode,
        identifier,
      ) ||
      startsWithDigit;

    setOutputIdentifierError(isDuplicate && identifier !== "");
    setClassicalOutputIdentifierError(isDuplicate && identifier !== "");
  }, [nodes, node.data]);

  const handleYChange = (e, field) => {
    const value = e.target.value;

    if (field === "indices") {
      setIndices(value);

      let isValid = true;
      if (value.trim() !== "") {
        isValid = /^(\d+)(,\d+)*$/.test(value);
      }

      setError(!isValid);

      node.data[field] = value;
      updateNodeValue(node.id, field, value); // Store raw value
    } else {
      // Other fields: only allow numeric input
      const number = Number(value);

      // If it's NaN or starts with a letter, set error
      const startsWithLetter = /^[a-zA-Z_]/.test(value) && value !== "";
      const invalidNumber = isNaN(number);

      setError(startsWithLetter || invalidNumber);

      node.data[field] = value;
      updateNodeValue(node.id, field, number);
    }

    setSelectedNode(node);
  };

  const id = node.id;

  const storedData = nodes.find((n) => n.id === id)?.data ?? data;
  const basisError = measurementBasisError(
    storedData.basis,
    storedData.indices,
  );

  const handleBasisChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const cursor = input.selectionStart;
    input.value = input.value.toUpperCase();
    input.setSelectionRange(cursor, cursor);
    updateNodeValue(id, "basis", input.value);
  };

  const [remoteHighlightColor, setRemoteHighlightColor] = useState<
    string | null
  >(null);

  useEffect(() => {
    const checkRemoteSelection = () => {
      let foundColor: string | null = null;
      let foundName: string | null = null;

      // Loop through all active client states in the room
      awareness.getStates().forEach((state: any) => {
        // Check if a peer has selected this specific node ID
        if (state.cursor && state.cursor.mySelectedNodeId === id) {
          foundColor = state.cursor.color;
          foundName = state.cursor.name;
        }
      });

      setRemoteHighlightColor(foundColor);
      console.log("COLOR", foundColor, foundName);
    };

    // Run once immediately on mount
    checkRemoteSelection();

    // 3. Listen to remote awareness updates
    awareness.on("change", checkRemoteSelection);

    // Clean up listener when the node unmounts
    return () => {
      awareness.off("change", checkRemoteSelection);
    };
  }, [id]); // Re-run if node ID changes

  return (
    <div className="grand-parent">
      <div
        className={"w-[320px] bg-white border border-solid shadow-md"}
        style={{
          height: `${dynamicHeight}px`,
          borderColor: remoteHighlightColor
            ? remoteHighlightColor
            : selected
              ? "#3B82F6"
              : "#374151",
          boxShadow: remoteHighlightColor
            ? `0 0 0 3px ${remoteHighlightColor}40, 0 0 12px ${remoteHighlightColor}` // Glowing aura ring
            : undefined,
        }}
      >
        {(outputIdentifierError || classicalOutputIdentifierError) && (
          <div className="absolute top-2 right-[-50px] group z-20">
            <AlertCircle className="text-red-600 w-5 h-5" />
            <div className="absolute top-5 left-[20px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap">
              Identifier is not unique or starts with a number
            </div>
          </div>
        )}
        {error && (
          <div className="absolute top-2 right-[-50px] group z-20">
            <AlertCircle className="text-red-600 w-5 h-5" />
            <div className="absolute top-[75px] left-[20px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap">
              Indices is not an integer
            </div>
          </div>
        )}
        {basisError && (
          <div className="absolute top-2 right-[-50px] group z-20">
            <AlertCircle className="text-red-600 w-5 h-5" />
            <div className="absolute top-[105px] left-[20px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[150px] whitespace-nowrap">
              {basisError[0].toUpperCase() + basisError.slice(1)}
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
            <img
              src="measurementIcon2.png"
              alt="icon"
              className="w-[40px] h-[40px] object-contain flex-shrink-0"
            />
            <div className="h-full w-[1px] bg-black mx-2" />
            <span className="truncate font-semibold leading-none">
              <span className="font-semibold text-sm">
                <BlockTitle label="Measurement" />
              </span>
            </span>
          </div>
        </div>
        <div className="flex justify-center">
          <div className="custom-node-port-in mb-3 mt-2">
            <div className="relative flex flex-col items-start text-black text-center overflow-visible">
              <div className=" ml-6">
                <label
                  htmlFor="indices"
                  className="text-black text-xs mb-1 block"
                >
                  <ExperienceLabel
                  expert="Indices"
                  beginner="Qubits to Read Out"
                />
                </label>
                <input
                  ref={xRef}
                  id="indices"
                  type="text"
                  className={`p-1 text-black opacity-75 text-xs rounded-full w-[130px] text-center border-2 ${
                    error
                      ? "bg-red-500 border-red-500"
                      : "bg-white border-blue-300"
                  }`}
                  value={node.data.indices || indices}
                  placeholder="e.g. 1,2,3"
                  onChange={(e) => handleYChange(e, "indices")}
                />
              </div>
            </div>
          </div>
          <div className="mb-3 mt-2 ml-4 text-center">
            <label
              htmlFor={`basis-${id}`}
              className="text-black text-xs mb-1 block"
            >
              <ExperienceLabel
                  expert="Basis (default Z)"
                  beginner="Direction (default Z)"
                />
            </label>
            <input
              id={`basis-${id}`}
              type="text"
              className={`nodrag nopan p-1 text-black opacity-75 text-xs rounded-full w-[100px] text-center border-2 ${
                basisError
                  ? "bg-red-500 border-red-500"
                  : "bg-white border-blue-300"
              }`}
              value={storedData.basis ?? ""}
              placeholder="e.g. XYZ"
              onChange={handleBasisChange}
            />
          </div>
        </div>
        <div className="custom-node-port-in mb-3 mt-2">
          <div className="relative flex flex-col items-start text-black text-center overflow-visible">
            <div
              style={{
                padding: "4px",
                backgroundColor: "rgba(105, 145, 210, 0.2)",
                width: "45%",
              }}
            >
              <div className="flex items-center space-x-2 mt-2">
                <Handle
                  type="target"
                  id={`quantumHandleMeasurementInput0${node.id}`}
                  position={Position.Left}
                  className="z-10 circle-port-op !bg-blue-300 !border-black"
                  style={{ top: "20px" }}
                  isValidConnection={() => true}
                  isConnectable={
                    edges.filter(
                      (edge) =>
                        edge.targetHandle ===
                        `quantumHandleMeasurementInput0${node.id}`,
                    ).length < 1
                  }
                  isConnectableStart={false}
                />
                <div className="flex flex-col w-full text-center leading-tight">
                  <span className="text-black text-sm">
                    {node.data.inputs[0]?.outputIdentifier || "Register"}
                  </span>
                  <span className="text-[10px] text-gray-600">
                    type: quantum register
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="custom-node-port-out">
          <OutputPort
            node={node}
            index={0}
            type={"classical"}
            nodes={nodes}
            outputs={outputs}
            setOutputs={setOutputs}
            edges={edges}
            sizeError={classicalSizeError}
            outputIdentifierError={
              outputIdentifierError || startsWithDigitError
            }
            updateNodeValue={updateNodeValue}
            setOutputIdentifierError={setClassicalOutputIdentifierError}
            setSizeError={setClassicalSizeError}
            setSelectedNode={setSelectedNode}
            active={false}
          />
          <OutputPort
            node={node}
            index={1}
            type={"quantum"}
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
            active={false}
          />
        </div>
      </div>
    </div>
  );
});

MeasurementNode.displayName = "MeasurementNode";
