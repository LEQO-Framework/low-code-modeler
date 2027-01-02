import type { Node } from "reactflow";

const CLASSES = "The predicted class of each test entry";
const GROUPS = "The group of each data point";

/** What the output of a block means for beginners; at most two lines in the output box. */
const OUTPUT_MEANINGS: Record<string, string> = {
  "Basis Encoding": "Qubits that hold your number as 0s and 1s",
  "Angle Encoding": "One qubit per number, turned by its angle",
  "Amplitude Encoding": "Your numbers set how likely each result is",
  "Schmidt Decomposition": "Your numbers set how likely each result is",
  "Custom Encoding": "Qubits that hold your data in your own way",
  "Matrix Encoding": "The qubits after the matrix acted on them",
  "Qubit Array": "Qubits that all start as 0",

  "Grover Oracle": "The same qubits, with the chosen elements marked",
  "Grover Diffuser": "Marked elements more likely, the others less likely",
  "Grover's Search Algorithm":
    "The elements you search for are the most likely",
  "Deutsch-Jozsa": "Reads all 0 if constant, never if balanced",
  "QAOA Ansatz": "Good solutions are more likely than bad ones",
  "VQE Ansatz": "A state close to the lowest energy",
  "QUBO Solver": "Good yes/no choices are more likely",

  "Quantum Arithmetic Operator": "The result, stored in qubits",
  "Quantum Bitwise Operator": "The result, qubit by qubit",
  "Quantum Comparison Operator": "1 if the comparison is true, otherwise 0",
  "Classical Arithmetic Operator": "The result of the calculation",
  "Classical Bitwise Operator": "The result, bit by bit",
  "Classical Comparison Operator": "True or false",

  "Quantum Clustering": GROUPS,
  "Classical Clustering": GROUPS,
  "Quantum Neural Network": CLASSES,
  "Quantum K-Nearest Neighbours": CLASSES,
  "Quantum Parzen Windows": CLASSES,
  "Variational Quantum Classifier": CLASSES,
  "Support Vector Machine": CLASSES,
  "Quantum Support Vector Machine": CLASSES,
  "Neural Network": "The trained model",
  "Quantum Kernel Estimator": "How similar each pair of data points is",
  "Hybrid Autoencoder": "Your data with fewer values per entry",
};

const START_STATES: Record<string, string> = {
  "Bell State φ+": "2 qubits that always read the same",
  "Bell State φ-": "2 qubits that always read the same",
  "Bell State ψ+": "2 qubits that always read opposite values",
  "Bell State ψ-": "2 qubits that always read opposite values",
  GHZ: "Qubits that read all 0 or all 1",
  "Uniform Superposition": "A list of elements, all equally likely",
  "W-State": "Exactly one qubit reads 1, the others read 0",
  "Custom State": "Qubits in the state you described",
};

/** Explains the output of a block in simple words, null if there is nothing to add. */
export function outputMeaning(
  node: Pick<Node, "type" | "data">,
  portType: string,
): string | null {
  const { label, encodingType, quantumStateName, operator } = node.data ?? {};
  if (node.type === "algorithmNode" || node.type === "classicalAlgorithmNode") {
    return "A result of your own code";
  }
  if (label === "Prepare State") {
    return START_STATES[quantumStateName || "Bell State φ+"] ?? null;
  }
  if (label === "Measurement") {
    return portType === "classical"
      ? "A 0 or 1 for each qubit you read out"
      : "The same qubits after they were read out";
  }
  if (label?.endsWith("Min & Max Operator")) {
    return operator === "max" ? "The largest value" : "The smallest value";
  }
  const key =
    label === "Encode Value" ? encodingType || "Basis Encoding" : label;
  return Object.hasOwn(OUTPUT_MEANINGS, key) ? OUTPUT_MEANINGS[key] : null;
}
