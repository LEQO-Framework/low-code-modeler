/** Values of the "algorithm" setting, which k-medoids and OPTICS share. */
const ALGORITHMS: Record<string, string[]> = {
  "k-medoids": ["pam", "alternate"],
  optics: ["auto", "kd_tree", "ball_tree", "brute"],
};

/**
 * The settings of a clustering block that are not stored yet or do not fit the selected
 * clustering algorithm, with the default values the block displays for them.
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
  return missing;
}
