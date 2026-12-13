import { memo, useState, useEffect } from "react";
import {
  Handle,
  Position,
  Node,
  Edge,
  useUpdateNodeInternals,
} from "reactflow";
import { useStore } from "@/config/store";
import { shallow } from "zustand/shallow";
import { awareness } from "@/yjs";
import {
  CF_COLORS,
  ChamferedFrame,
  Diamond,
  DiamondTitle,
  DIAMOND_WIDTH,
  diamondHeight,
  edgeInset,
  handleOffsets,
  HEADER_HEIGHT,
} from "./controlFlowShapes";

const HALF = DIAMOND_WIDTH / 2;

const selector = (state: {
  selectedNode: Node | null;
  edges: Edge[];
  nodes: Node[];
  updateNodeValue: (nodeId: string, field: string, nodeVal: any) => void;
  updateNodeValues: (nodeId: string, values: Record<string, any>) => void;
  setNodes: (node: Node) => void;
  setSelectedNode: (node: Node) => void;
}) => ({
  selectedNode: state.selectedNode,
  edges: state.edges,
  nodes: state.nodes,
  setNodes: state.setNodes,
  updateNodeValue: state.updateNodeValue,
  updateNodeValues: state.updateNodeValues,
  setSelectedNode: state.setSelectedNode,
});

export const ControlStructureNode = memo((node: Node) => {
  const { data, selected } = node;
  const { updateNodeValue, updateNodeValues, setSelectedNode, edges } =
    useStore(
    selector,
    shallow,
  );
  const updateNodeInternals = useUpdateNodeInternals();
  const numberQuantumInputs = data.numberQuantumInputs || 1;
  const numberClassicalInputs = data.numberClassicalInputs || 1;
  const quantumHandles = Array.from(
    { length: numberQuantumInputs },
    (_, index) => index,
  );
  const classicalHandles = Array.from(
    { length: numberClassicalInputs },
    (_, index) => index,
  );
  const [quantumOutputHandles, setQuantumOutputHandles] = useState([0]);
  const [classicalOutputHandles, setClassicalOutputHandles] = useState([0]);
  const [condition, _setCondition] = useState("");

  console.log("quantumHandles", quantumHandles);
  console.log("data.numberQuantumInputs", data.numberQuantumInputs);
  console.log("numberQuantumInputs", numberQuantumInputs);

  useEffect(() => {
    // determine internal output handles (left side of right polygon) that are connected
    const connectedQuantumOutputs = quantumHandles.filter((index) =>
      edges.some(
        (edge) =>
          edge.targetHandle === `quantumHandleInputDynamic${node.id}-${index}`,
      ),
    );

    const connectedClassicalOutputs = classicalHandles.filter((index) =>
      edges.some(
        (edge) =>
          edge.targetHandle ===
          `classicalHandleInputDynamic${node.id}-${index}`,
      ),
    );

    if (node.data.condition !== null) {
      //updateNodeValue(node.id, "condition", node.data.condition);
    } else {
      updateNodeValue(node.id, "condition", condition);
    }
    setClassicalOutputHandles(connectedClassicalOutputs);
    setQuantumOutputHandles(connectedQuantumOutputs);
    updateNodeInternals(node.id);
  }, [edges, node.id, numberClassicalInputs, numberQuantumInputs]);

  // once the last free input of a kind is connected, add a new free input of that kind
  useEffect(() => {
    const isUsed = (handleId: string) =>
      edges.some(
        (edge) => edge.target === node.id && edge.targetHandle === handleId,
      );
    const grow: Record<string, number> = {};
    if (
      isUsed(
        `classicalHandleInputInitialization${node.id}-${numberClassicalInputs - 1}`,
      )
    ) {
      grow.numberClassicalInputs = numberClassicalInputs + 1;
    }
    if (
      isUsed(
        `quantumHandleInputInitialization${node.id}-${numberQuantumInputs - 1}`,
      )
    ) {
      grow.numberQuantumInputs = numberQuantumInputs + 1;
    }
    if (Object.keys(grow).length > 0) {
      updateNodeValues(node.id, grow);
    }
  }, [edges, node.id, numberClassicalInputs, numberQuantumInputs]);

  const offsets = handleOffsets(classicalHandles.length, quantumHandles.length);
  const diamondH = diamondHeight(
    classicalHandles.length,
    quantumHandles.length,
  );
  const dynamicHeight = Math.max(
    1100 +
      Math.max(0, quantumHandles.length - 1 + (classicalHandles.length - 1)) *
        30,
    diamondH + 2 * HEADER_HEIGHT,
  );

  const id = node.id;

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

  const frameColor = remoteHighlightColor
    ? remoteHighlightColor
    : selected
      ? CF_COLORS.selected
      : CF_COLORS.frame;

  const isConnected = (handleId: string) =>
    edges.some((edge) => edge.targetHandle === handleId);

  // a handle on one of the four edges of a diamond
  // (start: centred at x = HALF, end: centred at x = 100% - HALF)
  const edgeHandle = (
    key: string,
    kind: "classical" | "quantum",
    dy: number,
    left: string,
    type: "source" | "target",
  ) => (
    <Handle
      key={key}
      type={type}
      id={key}
      position={type === "target" ? Position.Left : Position.Right}
      className={
        kind === "classical"
          ? "cf-port cf-port-classical !bg-orange-300 !border-black"
          : "cf-port cf-port-quantum !bg-blue-300 !border-black"
      }
      style={{ left, top: `calc(50% + ${dy}px)` }}
      isConnectable={true}
      isConnectableStart={type === "source"}
      isConnectableEnd={type === "target"}
    />
  );

  const inset = (dy: number) => edgeInset(dy, diamondH);

  return (
    <div
      className="grand-parent overflow-visible"
      style={{
        minWidth: "1700px",
        height: `${dynamicHeight}px`,
        position: "relative",
        zIndex: -100,
      }}
    >
      {/* Frame with the "Repeat" header, spanning from the centre of the start diamond to the centre of the end diamond */}
      <ChamferedFrame
        title="Repeat"
        strokeColor={frameColor}
        glowColor={remoteHighlightColor}
        style={{ top: 0, bottom: 0, left: HALF, right: HALF }}
      />

      {/* Repeat Start */}
      <Diamond cx={HALF} cy="50%" height={diamondH}>
        <DiamondTitle>Repeat Start</DiamondTitle>
        <span className="text-base mt-1">Number:</span>
        <input
          placeholder="Enter condition"
          className="mt-1 text-center rounded-md border border-solid bg-white"
          style={{
            fontSize: "12px",
            height: "24px",
            width: "150px",
            borderColor: CF_COLORS.diamondStroke,
          }}
          value={node.data.condition || ""}
          onChange={(e) => {
            node.data["condition"] = e.target.value;
            updateNodeValue(node.id, "condition", e.target.value);
            setSelectedNode(node);
          }}
        />
      </Diamond>

      {/* Inputs: left edge of the start diamond */}
      {classicalHandles.map((index, i) =>
        edgeHandle(
          `classicalHandleInputInitialization${node.id}-${index}`,
          "classical",
          offsets.classical[i],
          `${inset(offsets.classical[i])}px`,
          "target",
        ),
      )}
      {quantumHandles.map((index, i) =>
        edgeHandle(
          `quantumHandleInputInitialization${node.id}-${index}`,
          "quantum",
          offsets.quantum[i],
          `${inset(offsets.quantum[i])}px`,
          "target",
        ),
      )}

      {/* Into the loop body: right edge of the start diamond */}
      {classicalHandles.map(
        (index, i) =>
          isConnected(
            `classicalHandleInputInitialization${node.id}-${index}`,
          ) &&
          edgeHandle(
            `classicalHandleOutputInitialization${node.id}-${index}`,
            "classical",
            offsets.classical[i],
            `${DIAMOND_WIDTH - inset(offsets.classical[i])}px`,
            "source",
          ),
      )}
      {quantumHandles.map(
        (index, i) =>
          isConnected(`quantumHandleInputInitialization${node.id}-${index}`) &&
          edgeHandle(
            `quantumHandleOutputInitialization${node.id}-${index}`,
            "quantum",
            offsets.quantum[i],
            `${DIAMOND_WIDTH - inset(offsets.quantum[i])}px`,
            "source",
          ),
      )}

      {/* Repeat End */}
      <Diamond cx={`calc(100% - ${HALF}px)`} cy="50%" height={diamondH}>
        <DiamondTitle>Repeat End</DiamondTitle>
      </Diamond>

      {/* Out of the loop body: left edge of the end diamond */}
      {classicalHandles.map(
        (index, i) =>
          isConnected(
            `classicalHandleInputInitialization${node.id}-${index}`,
          ) &&
          edgeHandle(
            `classicalHandleInputDynamic${node.id}-${index}`,
            "classical",
            offsets.classical[i],
            `calc(100% - ${DIAMOND_WIDTH - inset(offsets.classical[i])}px)`,
            "target",
          ),
      )}
      {quantumHandles.map(
        (index, i) =>
          isConnected(`quantumHandleInputInitialization${node.id}-${index}`) &&
          edgeHandle(
            `quantumHandleInputDynamic${node.id}-${index}`,
            "quantum",
            offsets.quantum[i],
            `calc(100% - ${DIAMOND_WIDTH - inset(offsets.quantum[i])}px)`,
            "target",
          ),
      )}

      {/* Final outputs: right edge of the end diamond */}
      {classicalHandles.map(
        (index, i) =>
          isConnected(`classicalHandleInputDynamic${node.id}-${index}`) &&
          edgeHandle(
            `classicalHandleOutputDynamic${node.id}-${index}`,
            "classical",
            offsets.classical[i],
            `calc(100% - ${inset(offsets.classical[i])}px)`,
            "source",
          ),
      )}
      {quantumHandles.map(
        (index, i) =>
          isConnected(`quantumHandleInputDynamic${node.id}-${index}`) &&
          edgeHandle(
            `quantumHandleOutputDynamic${node.id}-${index}`,
            "quantum",
            offsets.quantum[i],
            `calc(100% - ${inset(offsets.quantum[i])}px)`,
            "source",
          ),
      )}
    </div>
  );
});
