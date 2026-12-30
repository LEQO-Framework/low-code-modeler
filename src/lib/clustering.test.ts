import type { Edge, Node } from "reactflow";
import { expect, test } from "vitest";
import { correctClusteringBlock } from "./clustering";

const PORTS = [
  "entityPointsUrl",
  "numberOfClusters",
  "maxIterations",
  "initializationMethod",
  "algorithm",
];

/** K-medoids block of an older model, with a connection to each of its ports. */
function oldBlock(id: string): { node: Node; edges: Edge[] } {
  const edges = PORTS.map((port, index) => ({
    id: `${id}-${port}`,
    source: `${id}-source-${index}`,
    target: id,
    targetHandle: `classicalHandlePluginInput${index}${id}`,
  }));
  const data = {
    pluginName: "Classical Clustering",
    clusteringAlgorithm: "k-medoids",
    initializationMethod: "build",
    algorithm: "alternate",
    dataInputs: PORTS.map((parameter) => ({ parameter })),
    inputs: edges.map((edge) => ({ id: edge.source, edgeId: edge.id })),
  };
  return { node: { id, position: { x: 0, y: 0 }, data }, edges };
}

const a = oldBlock("a");
const b = oldBlock("b");
const state = { nodes: [a.node, b.node], edges: [...a.edges, ...b.edges] };
const kept = (id: string) => PORTS.slice(0, 3).map((port) => `${id}-${port}`);

test("correctClusteringBlock removes the ports for dropdowns and their connections", () => {
  const { nodes, edges } = correctClusteringBlock(state, "a");
  expect(nodes[0].data).toMatchObject({
    initializationMethod: "build",
    algorithm: "alternate",
    dataInputs: PORTS.slice(0, 3).map((parameter) => ({ parameter })),
  });
  expect(nodes[0].data.inputs.map((i: any) => i.edgeId)).toEqual(kept("a"));
  expect(nodes[1]).toBe(b.node);
  expect(edges.map((e) => e.id)).toEqual([
    ...kept("a"),
    ...b.edges.map((e) => e.id),
  ]);
});

test("correctClusteringBlock keeps the corrections of other blocks", () => {
  const corrected = correctClusteringBlock(
    correctClusteringBlock(state, "a"),
    "b",
  );
  expect(corrected.edges.map((e) => e.id)).toEqual([...kept("a"), ...kept("b")]);
  expect(correctClusteringBlock(corrected, "a")).toEqual(corrected);
});

test("correctClusteringBlock ignores a removed block", () => {
  expect(correctClusteringBlock(state, "missing")).toEqual(state);
});
