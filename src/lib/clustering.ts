import type { Edge, Node } from "reactflow";

/** Wrong values of older models -> the names QHAna expects. */
const RENAMED_VALUES = new Map<unknown, string>([
  ["state_prepartion", "state_preparation"],
  ["k-medoids++", "k_medoids_pp"],
  ["quantum-k-means", "k-means"],
]);

export const normalizeClusteringValue = (value: any) =>
  RENAMED_VALUES.get(value) ?? value;

/** Values of the "algorithm" setting, which k-medoids and OPTICS share. */
const ALGORITHMS: Record<string, string[]> = {
  "k-medoids": ["pam", "alternate"],
  optics: ["auto", "kd_tree", "ball_tree", "brute"],
};

/** Settings with a dropdown. K-medoids blocks of older models also have ports for them. */
const DROPDOWN_SETTINGS = ["initializationMethod", "algorithm"];

/**
 * The settings of a clustering block that are not stored yet, do not fit the selected
 * clustering algorithm or have an outdated name, with the values the block displays.
 */
export function missingClusteringSettings(data: any): Record<string, unknown> {
  const isQuantum = data.pluginName === "Quantum Clustering";
  if (!isQuantum && data.pluginName !== "Classical Clustering") return {};

  const clusteringAlgorithm =
    normalizeClusteringValue(data.clusteringAlgorithm) || "k-means";
  const defaults: Record<string, unknown> = { clusteringAlgorithm };
  if (isQuantum) defaults.variant = "negative_rotation";
  if (clusteringAlgorithm === "k-medoids") {
    defaults.initializationMethod = "random";
  }
  if (clusteringAlgorithm === "optics") {
    defaults.method = "xi";
    defaults.metric = "euclidean";
    if (data.metric === "minkowski") defaults.minkowskiPValue = 2;
  }
  const missing = Object.fromEntries(
    Object.entries(defaults).filter(([key]) => !data[key]),
  );

  const algorithms = ALGORITHMS[clusteringAlgorithm];
  if (algorithms && !algorithms.includes(data.algorithm)) {
    missing.algorithm = algorithms[0];
  }
  for (const key of [
    "clusteringAlgorithm",
    "variant",
    "initializationMethod",
  ]) {
    const value = normalizeClusteringValue(data[key]);
    if (value !== data[key]) missing[key] = value;
  }
  // Older models declare minSteepness as int, QHAna expects a float.
  const isOutdated = (input: any) =>
    input.parameter === "minSteepness" && input.data_type === "int";
  const hasDropdown = (input: any) =>
    DROPDOWN_SETTINGS.includes(input.parameter);
  if (data.dataInputs?.some((i: any) => isOutdated(i) || hasDropdown(i))) {
    missing.dataInputs = data.dataInputs
      .filter((input: any) => !hasDropdown(input))
      .map((input: any) =>
        isOutdated(input) ? { ...input, data_type: "float" } : input,
      );
  }
  return missing;
}

/**
 * Stores the missing settings of a clustering block and removes the connections to
 * ports it no longer has.
 */
export function correctClusteringBlock(
  { nodes, edges }: { nodes: Node[]; edges: Edge[] },
  nodeId: string,
): { nodes: Node[]; edges: Edge[] } {
  const block = nodes.find((node) => node.id === nodeId);
  if (!block) return { nodes, edges };
  const data = { ...block.data, ...missingClusteringSettings(block.data) };
  const handles = (data.dataInputs ?? []).map(
    (_: any, index: number) => `classicalHandlePluginInput${index}${nodeId}`,
  );
  const removed = edges.filter(
    (edge) => edge.target === nodeId && !handles.includes(edge.targetHandle),
  );
  data.inputs = (data.inputs ?? []).filter(
    (input: any) => !removed.some((edge) => edge.id === input.edgeId),
  );
  return {
    nodes: nodes.map((node) => (node === block ? { ...node, data } : node)),
    edges: edges.filter((edge) => !removed.includes(edge)),
  };
}
