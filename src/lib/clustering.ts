/** Wrong values of older models -> the names QHAna expects. */
const RENAMED_VALUES = new Map<unknown, string>([
  ["state_prepartion", "state_preparation"],
  ["k-medoids++", "k_medoids_pp"],
]);

export const normalizeClusteringValue = (value: any) =>
  RENAMED_VALUES.get(value) ?? value;

/** Values of the "algorithm" setting, which k-medoids and OPTICS share. */
const ALGORITHMS: Record<string, string[]> = {
  "k-medoids": ["pam", "alternate"],
  optics: ["auto", "kd_tree", "ball_tree", "brute"],
};

/**
 * The settings of a clustering block that are not stored yet, do not fit the selected
 * clustering algorithm or have an outdated name, with the values the block displays.
 */
export function missingClusteringSettings(data: any): Record<string, unknown> {
  const isQuantum = data.pluginName === "Quantum Clustering";
  if (!isQuantum && data.pluginName !== "Classical Clustering") return {};

  const clusteringAlgorithm = data.clusteringAlgorithm || "k-means";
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
  for (const key of ["variant", "initializationMethod"]) {
    const value = normalizeClusteringValue(data[key]);
    if (value !== data[key]) missing[key] = value;
  }
  // Older models declare minSteepness as int, QHAna expects a float.
  const isOutdated = (input: any) =>
    input.parameter === "minSteepness" && input.data_type === "int";
  if (data.dataInputs?.some(isOutdated)) {
    missing.dataInputs = data.dataInputs.map((input: any) =>
      isOutdated(input) ? { ...input, data_type: "float" } : input,
    );
  }
  return missing;
}
