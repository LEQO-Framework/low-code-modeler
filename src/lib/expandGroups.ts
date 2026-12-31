import type { Edge, Node } from "reactflow";

/**
 * The backend does not know groups: removes them and connects their edges directly to the
 * blocks inside.
 */
export function expandGroups(
  allNodes: Node[],
  allEdges: Edge[],
): { nodes: Node[]; edges: Edge[] } {
  const expandedEdges: Edge[] = [];

  const findNodeFromHandle = (
    handleId: string | null,
    groupId: string,
  ): Node | undefined => {
    if (!handleId) return undefined;
    const children = allNodes.filter(
      (n) => n.parentNode === groupId && n.type !== "groupNode",
    );
    // the handle ID ends with the ID of the node it belongs to, which can also
    // sit in a nested group
    const isInside = (n: Node) => {
      let parentId = n.parentNode;
      while (parentId) {
        if (parentId === groupId) return true;
        parentId = allNodes.find((p) => p.id === parentId)?.parentNode;
      }
      return false;
    };
    const match = allNodes
      .filter(
        (n) => n.type !== "groupNode" && handleId.endsWith(n.id) && isInside(n),
      )
      .toSorted((a, b) => b.id.length - a.id.length)[0];
    if (match) return match;
    // fallback: for a group handle (groupInput/groupOutput),
    // take the first or last child node
    if (handleId.includes("groupInput")) {
      // take the first child node with a free input
      return (
        children.find(
          (n) => n.type === "gateNode" && n.data?.inputs?.length > 0,
        ) ?? children[0]
      );
    }
    if (handleId.includes("groupOutput")) {
      // take the last child node (output)
      return children[children.length - 1];
    }
    return children[0];
  };

  for (const edge of allEdges) {
    const srcNode = allNodes.find((n) => n.id === edge.source);
    const tgtNode = allNodes.find((n) => n.id === edge.target);

    if (srcNode?.type === "groupNode" || tgtNode?.type === "groupNode") {
      const realSrc =
        srcNode?.type === "groupNode"
          ? (findNodeFromHandle(edge.sourceHandle, srcNode.id) ??
            allNodes.filter(
              (n) => n.parentNode === srcNode.id && n.type !== "groupNode",
            )[0])
          : srcNode;
      const realTgt =
        tgtNode?.type === "groupNode"
          ? (findNodeFromHandle(edge.targetHandle, tgtNode.id) ??
            allNodes.filter(
              (n) => n.parentNode === tgtNode.id && n.type !== "groupNode",
            )[0])
          : tgtNode;

      if (realSrc && realTgt) {
        // build the correct handle IDs if these were group handles
        const newSourceHandle = edge.sourceHandle?.includes("groupOutput")
          ? `quantumHandleGateOutput0${realSrc.id}`
          : edge.sourceHandle;
        const newTargetHandle = edge.targetHandle?.includes("groupInput")
          ? `quantumHandleGateInput0${realTgt.id}`
          : edge.targetHandle;

        expandedEdges.push({
          ...edge,
          id: `expanded-${edge.id}`,
          source: realSrc.id,
          target: realTgt.id,
          sourceHandle: newSourceHandle,
          targetHandle: newTargetHandle,
        });
      }
    } else {
      expandedEdges.push(edge);
    }
  }

  const nodes = allNodes
    .map((n) => ({
      ...n,
      parentNode: undefined,
      extent: undefined,
      position: n.positionAbsolute ?? n.position,
    }))
    .filter((n) => n.type !== "groupNode");
  return { nodes, edges: expandedEdges };
}
