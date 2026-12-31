import { memo, useState, useEffect } from "react";
import { ExperienceLabel, ExperienceTitle } from "./experienceLabel";
import { Node } from "reactflow";
import { useStore } from "@/config/store";
import { shallow } from "zustand/shallow";
import { cn } from "@/lib/utils";
import { CircuitLevelButton } from "../utils/circuitLevelButton";
import OutputPort, { useOutputTextHeight } from "../utils/outputPort";
import { useMixedView } from "@/lib/mixedView";
import { awareness } from "@/yjs";
import { AlertCircle } from "lucide-react";
import { balancedMaskError } from "@/lib/deutschJozsa";

const selector = (state: any) => ({
  updateNodeValue: state.updateNodeValue,
  nodes: state.nodes,
  edges: state.edges,
  setSelectedNode: state.setSelectedNode,
});

export const DeutschJozsaNode = memo((node: Node) => {
  const { id, data, selected } = node;
  const { updateNodeValue, nodes, edges, setSelectedNode } =
    useStore(selector, shallow);

  const [numQubitsStr, setNumQubitsStr] = useState(String(data.numQubits || 3));
  const [oracleType, setOracleType] = useState(data.oracleType || "balanced");
  const [balancedMaskStr, setBalancedMaskStr] = useState(
    String(data.balancedMask || 5),
  );
  const [constantValue, setConstantValue] = useState(data.constantValue ?? 0);

  const [outputs, setOutputs] = useState(data.outputs || []);
  const [outputIdentifierError, setOutputIdentifierError] = useState(false);
  const [sizeError, setSizeError] = useState(false);

  // Dynamic context state tracking for room collaborative view states
  const mixedView = useMixedView();
  const outputTextHeight = useOutputTextHeight();
  const [missingQubitsError, setMissingQubitsError] = useState(false);
  const [maskError, setMaskError] = useState<string | null>(null);

  // the fields show these defaults, so validation and compilation have to see them too
  useEffect(() => {
    const defaults = {
      numQubits: 3,
      oracleType: "balanced",
      balancedMask: 5,
      constantValue: 0,
    };
    for (const [field, value] of Object.entries(defaults)) {
      if (data[field] === undefined) updateNodeValue(id, field, value);
    }
  }, [id]);

  useEffect(() => {
    setMissingQubitsError(numQubitsStr.trim() === "");

    if (oracleType !== "balanced") {
      setMaskError(null);
    } else if (balancedMaskStr.trim() === "") {
      setMaskError("Balanced mask is required.");
    } else {
      setMaskError(
        balancedMaskError(
          parseInt(numQubitsStr, 10),
          parseInt(balancedMaskStr, 10),
        ),
      );
    }
  }, [numQubitsStr, balancedMaskStr, oracleType]);

  const handleChange = (field: string, value: any) => {
    data[field] = value;
    updateNodeValue(id, field, value);
    setSelectedNode(node);
  };

  const [remoteHighlightColor, setRemoteHighlightColor] = useState<
    string | null
  >(null);

  useEffect(() => {
    const checkRemoteSelection = () => {
      let foundColor: string | null = null;

      // Loop through all active client states in the room
      awareness.getStates().forEach((state: any) => {
        // Check if a peer has selected this specific node ID
        if (state.cursor && state.cursor.mySelectedNodeId === id) {
          foundColor = state.cursor.color;
        }
      });

      setRemoteHighlightColor(foundColor);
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
    <div className="grand-parent" style={{ width: 320, height: 400 + outputTextHeight }}>
      <div className="grand-parent">
        <div
          className={cn(
            "w-[320px] bg-white border border-solid border-gray-700 shadow-md relative",
            selected && "border-blue-500",
            mixedView && "border-purple-400",
          )}
          style={{
            borderColor: remoteHighlightColor
              ? remoteHighlightColor
              : selected
                ? "#3B82F6"
                : "#374151",
            boxShadow: remoteHighlightColor
              ? `0 0 0 3px ${remoteHighlightColor}40, 0 0 12px ${remoteHighlightColor}` // Glowing aura ring
              : undefined,
            height: `${400 + outputTextHeight}px`,
          }}
        >
          {missingQubitsError && (
            <div className="absolute top-2 right-[-40px] group z-20">
              <AlertCircle className="text-red-600 w-5 h-5" />
              <div className="absolute top-5 left-[30px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[180px] whitespace-nowrap">
                Number of qubits is required.
              </div>
            </div>
          )}

          {maskError && (
            <div className="absolute top-2 right-[-40px] group z-20">
              <AlertCircle className="text-red-600 w-5 h-5" />
              <div
                className="absolute left-[30px] z-10 bg-white text-xs text-red-600 border border-red-400 px-3 py-1 rounded shadow min-w-[180px] whitespace-nowrap"
                style={{
                  top: missingQubitsError ? "50px" : "35px",
                }}
              >
                {maskError}
              </div>
            </div>
          )}
          {/* HEADER */}
          <div className="w-full flex items-center" style={{ height: "52px" }}>
            <div
              className="w-full bg-blue-300 py-1 px-2 flex items-center"
              style={{ height: "inherit" }}
            >
              <img
                src="deutschJozsaIcon.png"
                alt="DJ icon"
                className="w-[40px] h-[40px] object-contain flex-shrink-0"
              />
              <div className="h-full w-[1px] bg-black mx-2" />
              <div className="flex flex-col justify-center pl-2 leading-tight select-none w-full">
                <span className="font-semibold text-sm">
                  <ExperienceTitle
                    expert="Deutsch-Jozsa Algorithm"
                    beginner="Function Checker (Balanced/Constant)"
                  />
                </span>
              </div>
              <CircuitLevelButton nodeId={id} />
            </div>
          </div>

          {/* CONFIGURATION BODY */}
          <div className="px-4 py-1 mt-2">
            {/* NUMBER OF QUBITS / INPUT SIZE */}
            <div>
              <label className="text-xs font-semibold text-gray-700">
                <ExperienceLabel
                  expert="Number of Qubits:"
                  beginner="Input Size (Bits):"
                />
              </label>
              <input
                type="text"
                inputMode="numeric"
                className="w-full p-1 mt-1 text-sm text-center text-black border-2 border-blue-200 rounded-full outline-none focus:border-blue-400 transition-colors"
                value={numQubitsStr}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "");
                  setNumQubitsStr(val);
                  const parsed = parseInt(val, 10);
                  if (!isNaN(parsed)) {
                    handleChange("numQubits", parsed);
                  }
                }}
              />
            </div>

            {/* ORACLE TYPE / BEHAVIOR TYPE */}
            <div className="mt-2">
              <label className="text-xs font-semibold text-gray-700">
                <ExperienceLabel
                  expert="Oracle Type:"
                  beginner="Behavior Type:"
                />
              </label>
              <select
                className="w-full p-1 mt-1 bg-white rounded-full text-center text-sm text-black border-2 border-blue-200 outline-none focus:border-blue-400 transition-colors"
                value={oracleType}
                onChange={(e) => {
                  setOracleType(e.target.value);
                  handleChange("oracleType", e.target.value);
                }}
              >
                <option value="balanced">Balanced</option>
                <option value="constant">Constant</option>
              </select>
            </div>

            {oracleType === "balanced" ? (
              <div className="mt-2">
                <label className="text-xs font-semibold text-gray-700">
                  <ExperienceLabel
                  expert="Balanced Mask:"
                  beginner="Deciding Bits (as a Number):"
                />
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g., 5"
                  className="w-full p-1 mt-1 text-sm text-center text-black border-2 border-blue-200 rounded-full outline-none focus:border-blue-400 transition-colors"
                  value={balancedMaskStr}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, "");
                    setBalancedMaskStr(val);
                    const parsed = parseInt(val, 10);
                    if (!isNaN(parsed)) {
                      handleChange("balancedMask", parsed);
                    }
                  }}
                />
              </div>
            ) : (
              <div className="mt-2">
                <label className="text-xs font-semibold text-gray-700">
                  <ExperienceLabel
                  expert="Constant Value:"
                  beginner="The Function Always Gives:"
                />
                </label>
                <select
                  className="w-full p-2 mt-1 text-sm text-center text-black border-2 border-blue-200 rounded-full outline-none focus:border-blue-400 transition-colors"
                  value={constantValue}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setConstantValue(val);
                    handleChange("constantValue", val);
                  }}
                >
                  <option value={0}>0</option>
                  <option value={1}>1</option>
                </select>
              </div>
            )}
          </div>

          {/* NATIVE OUTPUT PORT */}
          <div className="custom-node-port-out absolute bottom-4 right-0">
            <OutputPort
              node={node}
              index={0}
              type={"quantum"}
              nodes={nodes}
              outputs={outputs}
              setOutputs={setOutputs}
              edges={edges}
              sizeError={sizeError}
              outputIdentifierError={outputIdentifierError}
              updateNodeValue={updateNodeValue}
              setOutputIdentifierError={setOutputIdentifierError}
              setSizeError={setSizeError}
              setSelectedNode={setSelectedNode}
              active={true}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

DeutschJozsaNode.displayName = "DeutschJozsaNode";
