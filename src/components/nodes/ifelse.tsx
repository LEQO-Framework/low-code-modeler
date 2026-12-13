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
import { Input } from "antd";
import { Button } from "antd";
import { awareness } from "@/yjs";
import {
  AREA_PATTERNS,
  BAND_HEIGHT,
  CF_COLORS,
  ChamferedFrame,
  Diamond,
  DiamondTitle,
  DIAMOND_WIDTH,
  edgeInset,
  handleOffsets,
  HEADER_HEIGHT,
} from "./controlFlowShapes";
import { ifElseLayout, laneHandleTop } from "@/lib/controlFlowLayout";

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

export const IfElseNode = memo((node: Node) => {
  const { nodes, updateNodeValue, updateNodeValues, setSelectedNode, edges } =
    useStore(
    selector,
    shallow,
  );
  const updateNodeInternals = useUpdateNodeInternals();

  const { data, selected } = node;
  const numberClassicalInputs = data.numberClassicalInputs || 1;

  const numberQuantumInputs = data.numberQuantumInputs || 1;

  const quantumHandles = Array.from(
    { length: numberQuantumInputs },
    (_, i) => i,
  );
  const classicalHandles = Array.from(
    { length: numberClassicalInputs },
    (_, i) => i,
  );

  console.log("quantumHandles", quantumHandles);
  console.log("classicalHandles", classicalHandles);

  const [quantumOutputHandles, setQuantumOutputHandles] = useState([0]);
  const [_quantumOutputHandlesElse, setQuantumOutputHandlesElse] = useState([
    0,
  ]);
  const [classicalOutputHandles, setClassicalOutputHandles] = useState([0]);
  const [_classicalOutputHandlesElse, setClassicalOutputHandlesElse] = useState(
    [0],
  );
  const [collapsed, setColllapsed] = useState(false);

  const collapseParent = () => {
    setColllapsed(!collapsed);
    updateNodeValue(node.id, "collapsed", collapsed);
    console.log("collap");
    // Get the main node
    let mainNodes = document.querySelectorAll<HTMLDivElement>(
      "div.react-flow__node-ifElseNode",
    );

    // extract key and see if it matches data-id this is then the mainNode
    let mainNode: HTMLDivElement | undefined;
    mainNodes.forEach((nodeElement) => {
      const dataId = nodeElement.getAttribute("data-id");
      console.log("Checking node with data-id:", dataId);
      if (dataId === node.id) {
        // assuming node.id is available in scope
        mainNode = nodeElement;
      }
    });

    console.log("Main node:", mainNode);
    if (mainNode) {
      // Get the first child div (grand-parent where you set width)
      const firstChild =
        mainNode.querySelector<HTMLDivElement>("div.grand-parent");

      console.log("Main node:", mainNode);

      console.log("First child (grand-parent):", firstChild);
      if (firstChild) {
        for (let i = 0; i < nodes.length; i++) {
          console.log(node.data);
          console.log(nodes[i]);
          if (
            nodes[i].parentNode === node.id &&
            node.data.collapsed === "true"
          ) {
            updateNodeValue(nodes[i].id, "hidden", "true");
          } else if (
            nodes[i].parentNode === node.id &&
            node.data.collapsed === "false"
          ) {
            updateNodeValue(nodes[i].id, "hidden", "false");
          }
        }

        // Add 100 to it
        const newMinWidth = 400;
        // Set it back with "px"
        firstChild.style.minWidth = `${newMinWidth}px`;
        firstChild.style.height = `${newMinWidth}px`;
        console.log(`Updated minWidth to ${newMinWidth}px`);
        updateNodeValue(node.id, "collapsed", collapsed);
      }
    } else {
      console.error("Main node not found");
    }
  };

  useEffect(() => {
    // use conntected output handles (quantum & classical) in each block (then & else) to determine final output handles
    // each output handle in each block gets a final output handle

    // quantum output handles in then-block connected to a source
    const connectedQuantumOutputHandles = quantumHandles.filter((index) =>
      edges.some((edge) =>
        edge.targetHandle.startsWith(
          `quantumHandleDynamicOutput${index}${node.id}`,
        ),
      ),
    );
    console.log("connectedQuantumOutputHandles", connectedQuantumOutputHandles);
    setQuantumOutputHandles(connectedQuantumOutputHandles);

    // quantum output handles in else-block connected to a source
    const connectedOutputHandlesQuantumElse = quantumHandles.filter((index) =>
      edges.some((edge) =>
        edge.targetHandle.startsWith(
          `quantumHandleDynamicOutputElse${index}${node.id}`,
        ),
      ),
    );
    console.log(
      "connectedOutputHandlesQuantumElse",
      connectedOutputHandlesQuantumElse,
    );
    setQuantumOutputHandlesElse(connectedOutputHandlesQuantumElse);

    // classical input handles conntected to a source
    const connectedClassicalHandles = classicalHandles.filter((index) =>
      edges.some((edge) =>
        edge.targetHandle.startsWith(
          `classicalHandleInputInitialization${index}${node.id}`,
        ),
      ),
    );
    // classical output handles in then-block connected to a source
    const connectedOutputHandles = classicalHandles.filter((index) =>
      edges.some((edge) =>
        edge.targetHandle?.startsWith(
          `classicalHandleDynamicOutput${index}${node.id}`,
        ),
      ),
    );
    console.log("classical connectedOutputHandles", connectedOutputHandles);
    setClassicalOutputHandles(connectedOutputHandles);
    // classical output handles in else-block connected to a source
    const connectedOutputHandlesElse = classicalHandles.filter((index) =>
      edges.some((edge) =>
        edge.targetHandle?.startsWith(
          `classicalHandleDynamicOutputElse${index}${node.id}`,
        ),
      ),
    );
    console.log(
      "classical connectedOutputHandlesElse",
      connectedOutputHandlesElse,
    );
    setClassicalOutputHandlesElse(connectedOutputHandlesElse);

    const expectedClassicalHandles = classicalHandles.map(
      (index) => `classicalHandleInputInitialization${index}${node.id}`,
    );
    const lastClassicalHandle =
      expectedClassicalHandles[expectedClassicalHandles.length - 1];

    console.log("classicalHandles", classicalHandles);
    console.log("connectedClassicalHandles", connectedClassicalHandles);
    console.log("lastClassicalHandle", lastClassicalHandle);

    updateNodeInternals(node.id); // `nodeId` is the ID of the updated node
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
        `classicalHandleInputInitialization${numberClassicalInputs - 1}${node.id}`,
      )
    ) {
      grow.numberClassicalInputs = numberClassicalInputs + 1;
    }
    if (
      isUsed(
        `quantumHandleInputInitialization${numberQuantumInputs - 1}${node.id}`,
      )
    ) {
      grow.numberQuantumInputs = numberQuantumInputs + 1;
    }
    if (Object.keys(grow).length > 0) {
      updateNodeValues(node.id, grow);
    }
  }, [edges, node.id, numberClassicalInputs, numberQuantumInputs]);

  const offsets = handleOffsets(classicalHandles.length, quantumHandles.length);
  // sizes of the Then and Else areas grow with the blocks inside them (see lib/controlFlowLayout.ts)
  const layout = ifElseLayout(data);
  const diamondH = layout.diamondH;

  const id = node.id;

  const [remoteHighlightColor, setRemoteHighlightColor] = useState<
    string | null
  >(null);
  const [_selectingUserName, setSelectingUserName] = useState<string | null>(
    null,
  ); // technically not needed, could extend functionality to also show user name next to highlighted node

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
      setSelectingUserName(foundName);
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

  const isInputConnected = (handleId: string) =>
    edges.some((edge) => edge.targetHandle === handleId);

  // vertical positions of the handles on the inner lane lines
  const thenTop = (i: number) => `${laneHandleTop(layout, "then", i)}px`;
  const elseTop = (i: number) => `${laneHandleTop(layout, "else", i)}px`;
  // vertical centre of the diamonds: on the Else band, or in the middle of the collapsed block
  const centerY = collapsed ? diamondH / 2 : layout.centerY;

  const inputDiamond = (
    <>
      <DiamondTitle>If</DiamondTitle>
      <span className="text-base mt-1">Condition:</span>
      <Input
        size="small"
        placeholder="Enter condition"
        className="mt-1 text-center"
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
    </>
  );

  // input handles on the left edge of the "If" diamond, whose tip is at x = 0
  const inputHandles = (
    <>
      {classicalHandles.map((index, i) => {
        const dy = offsets.classical[i];
        return (
          <Handle
            key={`classical-${index}`}
            type="target"
            id={`classicalHandleInputInitialization${index}${node.id}`}
            position={Position.Left}
            className="cf-port cf-port-classical !bg-orange-300 !border-black"
            style={{
              left: `${edgeInset(dy, diamondH)}px`,
              top: `${centerY + dy}px`,
            }}
            isConnectable={true}
            isConnectableStart={false}
          />
        );
      })}
      {quantumHandles.map((index, i) => {
        const dy = offsets.quantum[i];
        return (
          <Handle
            key={`quantum-${index}`}
            type="target"
            id={`quantumHandleInputInitialization${index}${node.id}`}
            position={Position.Left}
            className="cf-port cf-port-quantum !bg-blue-300 !border-black"
            style={{
              left: `${edgeInset(dy, diamondH)}px`,
              top: `${centerY + dy}px`,
            }}
            isConnectable={true}
            isConnectableStart={false}
          />
        );
      })}
    </>
  );

  if (collapsed) {
    return (
      <div
        className="grand-parent overflow-visible"
        style={{
          position: "relative",
          width: `${DIAMOND_WIDTH}px`,
          height: `${diamondH}px`,
        }}
      >
        <Diamond cx="50%" cy="50%" height={diamondH}>
          {inputDiamond}
        </Diamond>
        {inputHandles}
        <Button
          onClick={() => {
            collapseParent();
            setColllapsed(!collapsed);
          }}
          icon={collapsed ? "-" : "+"}
          style={{
            position: "absolute",
            bottom: "0px",
            left: "50%",
            transform: "translateX(-50%)",
            border: "1px solid black",
            borderRadius: 0,
            zIndex: 30,
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="grand-parent overflow-visible"
      style={{
        overflow: "visible",
        width: `${layout.width}px`,
        height: `${layout.height}px`,
        position: "relative",
      }}
    >
      {/* Frame with the "Then" header, spanning from the centre of the "If" diamond to the centre of the "End if" diamond */}
      <ChamferedFrame
        title="Then"
        strokeColor={frameColor}
        glowColor={remoteHighlightColor}
        style={{ top: 0, bottom: 0, left: HALF, right: HALF }}
      />

      {/* The Then and Else areas, which hold the blocks of the two branches */}
      {(
        [
          ["then", HEADER_HEIGHT, layout.thenHeight],
          ["else", layout.elseTop, layout.elseHeight],
        ] as const
      ).map(([area, top, height]) => (
        <div
          key={area}
          className="absolute"
          style={{
            left: DIAMOND_WIDTH,
            width: layout.bodyWidth,
            top,
            height: area === "else" ? height - 2 : height,
            ...AREA_PATTERNS[area],
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          <span
            className="absolute font-semibold uppercase tracking-wide"
            style={{
              left: 14,
              top: 8,
              fontSize: 15,
              color: CF_COLORS.areaText,
              backgroundColor: "rgba(255, 255, 255, 0.85)",
              padding: "1px 6px",
              borderRadius: 4,
            }}
          >
            {area === "then" ? "Then branch" : "Else branch"}
          </span>
        </div>
      ))}

      {/* Lane lines separating the Then/Else area from the If and End if diamonds */}
      {[{ left: `${DIAMOND_WIDTH}px` }, { right: `${DIAMOND_WIDTH}px` }].map(
        (side, k) => (
          <div
            key={k}
            className="absolute"
            style={{
              ...side,
              top: HEADER_HEIGHT,
              bottom: 2,
              width: 3,
              marginLeft: -1,
              backgroundColor: CF_COLORS.frame,
              pointerEvents: "none",
              zIndex: 5,
            }}
          />
        ),
      )}

      {/* "Else" band across the whole block, dividing the Then area (top) from the Else area (bottom) */}
      <div
        className="absolute flex items-center justify-center font-bold"
        style={{
          left: HALF + 2,
          right: HALF + 2,
          top: layout.bandTop,
          height: BAND_HEIGHT,
          backgroundColor: CF_COLORS.header,
          color: CF_COLORS.headerText,
          borderTop: `2px solid ${CF_COLORS.frame}`,
          borderBottom: `2px solid ${CF_COLORS.frame}`,
          fontSize: 22,
          pointerEvents: "none",
          zIndex: 6,
        }}
      >
        Else
      </div>

      {/* true/false arrows from the "If" diamond into the two areas */}
      <svg
        className="absolute"
        style={{
          left: HALF,
          top: 0,
          width: HALF,
          height: "100%",
          overflow: "visible",
          pointerEvents: "none",
          zIndex: 6,
        }}
      >
        <defs>
          <marker
            id={`cf-arrow-${node.id}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto"
          >
            <path
              d="M 1 1 L 9 5 L 1 9"
              fill="none"
              stroke={CF_COLORS.frame}
              strokeWidth="1.5"
            />
          </marker>
        </defs>
        {[
          { y: HEADER_HEIGHT + layout.thenHeight / 2, label: "true" },
          { y: layout.elseTop + layout.elseHeight / 2, label: "false" },
        ].map(({ y, label }) => (
          <g key={label} stroke={CF_COLORS.frame} strokeWidth="3" fill="none">
            <line x1="90" y1={layout.centerY} x2="90" y2={y} />
            <line
              x1="90"
              y1={y}
              x2={HALF - 3}
              y2={y}
              markerEnd={`url(#cf-arrow-${node.id})`}
            />
          </g>
        ))}
      </svg>
      {[
        { text: "true", top: HEADER_HEIGHT + layout.thenHeight / 2 - 34 },
        { text: "false", top: layout.elseTop + layout.elseHeight / 2 + 6 },
      ].map(({ text, top }) => (
        <span
          key={text}
          className="absolute text-lg"
          style={{
            left: HALF + 95,
            top,
            color: CF_COLORS.frame,
            pointerEvents: "none",
            zIndex: 6,
          }}
        >
          {text}
        </span>
      ))}

      {/* "If" diamond */}
      <Diamond cx={HALF} cy={centerY} height={diamondH}>
        {inputDiamond}
      </Diamond>
      {inputHandles}

      {/* Handles on the left lane line: inputs passed into the Then and Else areas */}
      {classicalHandles.map(
        (index, i) =>
          isInputConnected(
            `classicalHandleInputInitialization${index}${node.id}`,
          ) && (
            <Handle
              key={`classicalSideThen-${index}`}
              type="source"
              id={`classicalHandleSideThen${index}${node.id}`}
              position={Position.Right}
              className="cf-port cf-port-classical !bg-orange-300 !border-black"
              style={{ left: `${DIAMOND_WIDTH}px`, top: thenTop(i) }}
              isConnectable={true}
            />
          ),
      )}
      {quantumHandles.map(
        (index, i) =>
          isInputConnected(
            `quantumHandleInputInitialization${index}${node.id}`,
          ) && (
            <Handle
              key={`quantumSideThen-${index}`}
              type="source"
              id={`quantumHandleSideThen${index}${node.id}`}
              position={Position.Right}
              className="cf-port cf-port-quantum !bg-blue-300 !border-black"
              style={{
                left: `${DIAMOND_WIDTH}px`,
                top: thenTop(classicalHandles.length + i),
              }}
              isConnectable={true}
            />
          ),
      )}
      {classicalHandles.map(
        (index, i) =>
          isInputConnected(
            `classicalHandleInputInitialization${index}${node.id}`,
          ) && (
            <Handle
              key={`classicalSideElse-${index}`}
              type="source"
              id={`classicalHandleSideElse${index}${node.id}`}
              position={Position.Right}
              className="cf-port cf-port-classical !bg-orange-300 !border-black"
              style={{ left: `${DIAMOND_WIDTH}px`, top: elseTop(i) }}
              isConnectable={true}
            />
          ),
      )}
      {quantumHandles.map(
        (index, i) =>
          isInputConnected(
            `quantumHandleInputInitialization${index}${node.id}`,
          ) && (
            <Handle
              key={`quantumSideElse-${index}`}
              type="source"
              id={`quantumHandleSideElse${index}${node.id}`}
              position={Position.Right}
              className="cf-port cf-port-quantum !bg-blue-300 !border-black"
              style={{
                left: `${DIAMOND_WIDTH}px`,
                top: elseTop(classicalHandles.length + i),
              }}
              isConnectable={true}
            />
          ),
      )}

      {/* Handles on the right lane line: results of the Then and Else areas */}
      {classicalHandles.map(
        (index, i) =>
          isInputConnected(
            `classicalHandleInputInitialization${index}${node.id}`,
          ) && (
            <Handle
              key={`classicalHandleDynamicOutput${index}${node.id}`}
              type="target"
              id={`classicalHandleDynamicOutput${index}${node.id}`}
              position={Position.Left}
              className="cf-port cf-port-classical !bg-orange-300 !border-black"
              style={{
                left: `calc(100% - ${DIAMOND_WIDTH}px)`,
                top: thenTop(i),
              }}
              isConnectable={true}
            />
          ),
      )}
      {quantumHandles.map(
        (index, i) =>
          isInputConnected(
            `quantumHandleInputInitialization${index}${node.id}`,
          ) && (
            <Handle
              key={`quantumHandleDynamicOutput${index}${node.id}`}
              type="target"
              id={`quantumHandleDynamicOutput${index}${node.id}`}
              position={Position.Left}
              className="cf-port cf-port-quantum !bg-blue-300 !border-black"
              style={{
                left: `calc(100% - ${DIAMOND_WIDTH}px)`,
                top: thenTop(classicalHandles.length + i),
              }}
              isConnectable={true}
              isValidConnection={() => true}
            />
          ),
      )}
      {classicalHandles.map(
        (index, i) =>
          isInputConnected(
            `classicalHandleInputInitialization${index}${node.id}`,
          ) && (
            <Handle
              key={`classicalHandleDynamicOutputElse${index}${node.id}`}
              type="target"
              id={`classicalHandleDynamicOutputElse${index}${node.id}`}
              position={Position.Left}
              className="cf-port cf-port-classical !bg-orange-300 !border-black"
              style={{
                left: `calc(100% - ${DIAMOND_WIDTH}px)`,
                top: elseTop(i),
              }}
              isConnectable={true}
            />
          ),
      )}
      {quantumHandles.map(
        (index, i) =>
          isInputConnected(
            `quantumHandleInputInitialization${index}${node.id}`,
          ) && (
            <Handle
              key={`quantumHandleDynamicOutputElse${index}${node.id}`}
              type="target"
              id={`quantumHandleDynamicOutputElse${index}${node.id}`}
              position={Position.Left}
              className="cf-port cf-port-quantum !bg-blue-300 !border-black"
              style={{
                left: `calc(100% - ${DIAMOND_WIDTH}px)`,
                top: elseTop(classicalHandles.length + i),
              }}
              isConnectable={true}
              isValidConnection={() => true}
            />
          ),
      )}

      {/* "End if" diamond with the final outputs on its right edge */}
      <Diamond cx={`calc(100% - ${HALF}px)`} cy={centerY} height={diamondH}>
        <DiamondTitle>End if</DiamondTitle>
      </Diamond>
      {classicalOutputHandles.map((index, i) => {
        const connected =
          isInputConnected(`classicalHandleDynamicOutput${index}${node.id}`) ||
          isInputConnected(
            `classicalHandleDynamicOutputElse${index}${node.id}`,
          );
        const dy = offsets.classical[i] ?? offsets.classical[0];
        return connected ? (
          <Handle
            key={`classicalHandleOutputFinal-${index}`}
            type="source"
            id={`classicalHandleOutputFinal-${index}`}
            position={Position.Right}
            className="cf-port cf-port-classical !bg-orange-300 !border-black"
            style={{
              left: `calc(100% - ${edgeInset(dy, diamondH)}px)`,
              top: `${centerY + dy}px`,
            }}
            isConnectable={true}
          />
        ) : null;
      })}
      {quantumHandles.map((index, i) => {
        const connected =
          isInputConnected(`quantumHandleDynamicOutput${index}${node.id}`) ||
          isInputConnected(`quantumHandleDynamicOutputElse${index}${node.id}`);
        const dy = offsets.quantum[i];
        return connected ? (
          <Handle
            key={`quantumHandleOutputFinal-${index}`}
            type="source"
            id={`quantumHandleOutputFinal-${index}`}
            position={Position.Right}
            className="cf-port cf-port-quantum !bg-blue-300 !border-black"
            style={{
              left: `calc(100% - ${edgeInset(dy, diamondH)}px)`,
              top: `${centerY + dy}px`,
            }}
            isConnectable={true}
          />
        ) : null;
      })}
    </div>
  );
});
