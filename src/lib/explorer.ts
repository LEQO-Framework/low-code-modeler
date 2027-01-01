import type { Edge, Node } from "reactflow";
import * as consts from "../constants";
import { controlValues } from "./controlValue";

/** Blocks shown first in the palette for beginners, enough for a first circuit. */
export const STARTER_BLOCKS = [
  consts.qubitLabel,
  "H",
  "X",
  "CNOT",
  "Measurement",
  "Prepare State",
];

/** Example models offered to beginners. */
export type StarterExample =
  | "hello_quantum"
  | "bell_state_phi_plus"
  | "grover_building_blocks";

/** Names of the blocks for beginners, in the palette and on the canvas. */
const BEGINNER_NAMES: Record<string, string> = {
  // data and qubits
  "Encode Value": "Turn Data into Qubits",
  "Basis Encoding": "Store a Number Bit by Bit",
  "Angle Encoding": "Store Numbers as Angles",
  "Amplitude Encoding": "Store Many Numbers in Few Qubits",
  "Custom Encoding": "Store Data in My Own Way",
  "Matrix Encoding": "Turn a Matrix into an Operation",
  "Schmidt Decomposition": "Build a State from Numbers",
  "Prepare State": "Choose a Start State",
  Measurement: "Readout the Result",
  "Qubit Array": "Group of Qubits",
  Ancilla: "Helper Qubits",
  Splitter: "Split Qubits",
  Merger: "Join Qubits",
  QFT: "Convert to Frequencies",
  "Inverse QFT": "Back from Frequencies",

  // algorithms
  "Grover Oracle": "Mark the Target(s)",
  "Grover Diffuser": "Emphasize Marked Target(s)",
  "Grover's Search Algorithm": "Search Element(s)",
  "Deutsch-Jozsa": "Function Checker",
  "QAOA Ansatz": "Find a Good Solution",
  "VQE Ansatz": "Find the Lowest Energy",
  "QUBO Solver": "Find the Best Yes/No Choices",

  // operators
  "Quantum Arithmetic Operator": "Calculate with Qubits",
  "Quantum Bitwise Operator": "Combine Qubits Bit by Bit",
  "Quantum Comparison Operator": "Compare Qubit Values",
  "Quantum Min & Max Operator": "Smallest or Largest Qubit Value",
  "Classical Arithmetic Operator": "Calculate with Numbers",
  "Classical Bitwise Operator": "Combine Bits",
  "Classical Comparison Operator": "Compare Values",
  "Classical Min & Max Operator": "Smallest or Largest Value",
  "If-Then-Else": "Choose a Path",
  Repeat: "Repeat Steps",
  "Custom Quantum Operator": "My Quantum Code",
  "Custom Classical Operator": "My Python Code",

  // machine learning
  "Quantum Clustering": "Group Similar Data (Quantum)",
  "Classical Clustering": "Group Similar Data",
  "Quantum Neural Network": "Learn from Examples (Quantum)",
  "Neural Network": "Learn from Examples",
  "Quantum K-Nearest Neighbours": "Classify by the Nearest Examples",
  "Quantum Parzen Windows": "Classify by Examples Nearby",
  "Quantum Kernel Estimator": "Measure How Similar Data Is",
  "Variational Quantum Classifier": "Train a Quantum Classifier",
  "Support Vector Machine": "Separate Data into Classes",
  "Hybrid Autoencoder": "Shrink Data",

  // templates
  [consts.grover]: "Search Step by Step",
  [consts.hadamard_test_real_part]: "Measure an Overlap (Real Part)",
  [consts.hadamard_test_imaginary_part]: "Measure an Overlap (Imaginary Part)",
  [consts.swap_test]: "Compare Two States",
  [consts.qaoa]: "Good Solution Step by Step",
  [consts.quantum_k_means]: "Group Data Step by Step",
};

/** Name of a block for beginners, null if the technical term is used. */
export const beginnerName = (label: string): string | null =>
  Object.hasOwn(BEGINNER_NAMES, label) ? BEGINNER_NAMES[label] : null;

/** Palette pictures that show the blocks with their beginner labels, in public/. */
const BEGINNER_ICONS: Record<string, string> = {
  "Encode Value": "PaletteIcon_Beginner_EncodeValue.png",
  "Basis Encoding": "PaletteIcon_Beginner_BasisEncoding.png",
  "Custom Encoding": "PaletteIcon_Beginner_CustomEncoding.png",
  "Angle Encoding": "PaletteIcon_Beginner_AngleEncoding.png",
  "Amplitude Encoding": "PaletteIcon_Beginner_AmplitudeEncoding.png",
  "Matrix Encoding": "PaletteIcon_Beginner_MatrixEncoding.png",
  "Schmidt Decomposition": "PaletteIcon_Beginner_SchmidtDecomposition.png",
  "Prepare State": "PaletteIcon_Beginner_PrepareState.png",
  Measurement: "PaletteIcon_Beginner_Measurement.png",
  QFT: "PaletteIcon_Beginner_QFT.png",
  "Inverse QFT": "PaletteIcon_Beginner_InverseQFT.png",
  Splitter: "PaletteIcon_Beginner_Splitter.png",
  Merger: "PaletteIcon_Beginner_Merger.png",
  "Qubit Array": "PaletteIcon_Beginner_QubitArray.png",
  "Deutsch-Jozsa": "PaletteIcon_Beginner_DJ.png",
  "Grover Oracle": "PaletteIcon_Beginner_Oracle.png",
  "Grover Diffuser": "PaletteIcon_Beginner_Diffuser.png",
  "Grover's Search Algorithm": "PaletteIcon_Beginner_Grover.png",
  "QAOA Ansatz": "PaletteIcon_Beginner_QAOAAnsatz.png",
  "VQE Ansatz": "PaletteIcon_Beginner_VQEAnsatz.png",
  "QUBO Solver": "PaletteIcon_Beginner_QUBOSolver.png",
  "Quantum Arithmetic Operator":
    "PaletteIcon_Beginner_QuantumArithmeticOperator.png",
  "Quantum Bitwise Operator": "PaletteIcon_Beginner_QuantumBitwiseOperator.png",
  "Quantum Comparison Operator":
    "PaletteIcon_Beginner_QuantumComparisonOperator.png",
  "Quantum Min & Max Operator":
    "PaletteIcon_Beginner_QuantumMinMaxOperator.png",
  "Classical Arithmetic Operator":
    "PaletteIcon_Beginner_ClassicalArithmeticOperator.png",
  "Classical Bitwise Operator":
    "PaletteIcon_Beginner_ClassicalBitwiseOperator.png",
  "Classical Comparison Operator":
    "PaletteIcon_Beginner_ClassicalComparisonOperator.png",
  "Classical Min & Max Operator":
    "PaletteIcon_Beginner_ClassicalMinMaxOperator.png",
  "Custom Quantum Operator": "PaletteIcon_Beginner_CustomQuantumOperator.png",
  "Custom Classical Operator":
    "PaletteIcon_Beginner_CustomClassicalOperator.png",
  "Quantum Clustering": "PaletteIcon_Beginner_QuantumClustering.png",
  "Quantum Neural Network": "PaletteIcon_Beginner_QuantumNeuralNetwork.png",
  "Quantum K-Nearest Neighbours":
    "PaletteIcon_Beginner_QuantumKNearestNeighbours.png",
  "Quantum Parzen Windows": "PaletteIcon_Beginner_QuantumParzenWindows.png",
  "Quantum Kernel Estimator": "PaletteIcon_Beginner_QuantumKernelEstimator.png",
  "Variational Quantum Classifier":
    "PaletteIcon_Beginner_VariationalQuantumClassifier.png",
  "Hybrid Autoencoder": "PaletteIcon_Beginner_HybridAutoencoder.png",
  "Classical Clustering": "PaletteIcon_Beginner_ClassicalClustering.png",
  "Support Vector Machine": "PaletteIcon_Beginner_SupportVectorMachine.png",
  "Neural Network": "PaletteIcon_Beginner_NeuralNetwork.png",
};

/** Palette picture of a block for beginners, null if there is no separate one. */
export const beginnerIcon = (label: string): string | null =>
  Object.hasOwn(BEGINNER_ICONS, label) ? BEGINNER_ICONS[label] : null;

interface SimpleExplanation {
  /** A few words, shown below the block in the palette. */
  hint: string;
  /** Explanation without formulas, shown when the block is selected. */
  text: string;
}

const PHASE_NOTE =
  "A measurement directly afterwards does not show this change, but it affects what later blocks such as Hadamard (H) do.";

const phaseGate = (angle: string): SimpleExplanation => ({
  hint: `Shifts the phase by ${angle}`,
  text: `Leaves 0 unchanged and shifts the phase of the 1 part of the qubit by ${angle}. ${PHASE_NOTE}`,
});

const rotation = (axis: string): SimpleExplanation => ({
  hint: "Sets how likely 0 and 1 are",
  text: `Turns the qubit around the ${axis}-axis by the angle you enter. For a qubit that starts as 0, the angle decides how likely a 1 is: 0° always gives 0, 90° gives 0 or 1 with a 50% chance each, and 180° always gives 1.`,
});

const controlled = (action: string): SimpleExplanation => ({
  hint: `If the top qubit is 1, ${action} the bottom one. If it is 0, nothing happens.`,
  text: `Works on two qubits, the control (top) and the target (bottom). If the control is 1, ${action} the target. If it is 0, nothing happens. If the control is in a superposition, the two qubits can become entangled, so their results depend on each other.`,
});

/** Explanations for beginners, by the label of the block. */
const SIMPLE_EXPLANATIONS: Record<string, SimpleExplanation> = {
  [consts.qubitLabel]: {
    hint: "A quantum bit, starts as 0",
    text: "A qubit is the quantum version of a bit. It starts as 0, and the blocks you connect to it change it step by step. Unlike a bit, it can also be in a mix of 0 and 1 until it is measured.",
  },
  I: {
    hint: "Does nothing",
    text: "Leaves the qubit as it is. It is mostly used as a placeholder.",
  },
  X: {
    hint: "Flips 0 and 1",
    text: "Turns 0 into 1 and 1 into 0, like a NOT in classical computing. Add it after a qubit to start with 1 instead of 0.",
  },
  Y: {
    hint: "Flips 0 and 1, and the phase",
    text: `Turns 0 into 1 and 1 into 0, like the X block, and also changes the phase. ${PHASE_NOTE}`,
  },
  Z: {
    hint: "Flips the sign of 1",
    text: `Leaves 0 unchanged and flips the sign of the 1 part of the qubit. ${PHASE_NOTE}`,
  },
  H: {
    hint: "Creates a 50:50 mix of 0 and 1",
    text: "Puts a qubit that is 0 or 1 into an equal mix of both, called a superposition. If you measure it right away, you get 0 or 1 with a 50% chance each, like tossing a coin. A second H undoes the first one.",
  },
  S: phaseGate("90°"),
  SDG: phaseGate("-90°"),
  T: phaseGate("45°"),
  TDG: phaseGate("-45°"),
  "P(λ)": phaseGate("the angle you enter"),
  "U1(λ)": phaseGate("the angle you enter"),
  "U2(φ,λ)": {
    hint: "Creates a 50:50 mix with phases you set",
    text: "Works like Hadamard (H), but you choose the phases: it first shifts the phase by λ, then turns 0 or 1 into an equal mix of both, and finally shifts the phase by φ. A measurement directly afterwards gives 0 or 1 with a 50% chance each.",
  },
  "U3(θ,φ,λ)": {
    hint: "Can do what any one-qubit gate does",
    text: "Works in three steps: it shifts the phase by λ, changes how likely 0 and 1 are by the angle θ, and shifts the phase by φ. With the right angles it does the same as any other gate for one qubit.",
  },
  "RX(θ)": rotation("X"),
  "RY(θ)": rotation("Y"),
  "RZ(θ)": {
    hint: "Changes the phase",
    text: `Turns the qubit around the Z-axis by the angle you enter. How likely 0 and 1 are stays the same, only the phase changes. ${PHASE_NOTE}`,
  },
  CNOT: {
    hint: "If the top qubit is 1, the bottom one flips. If it is 0, nothing happens.",
    text: "Works on two qubits, the control (top) and the target (bottom). If the control is 1, the target is flipped: 0 becomes 1 and 1 becomes 0. If it is 0, nothing happens. If you put an H on the control first, the two qubits become entangled: when both start as 0, their measurement results are always equal.",
  },
  CY: controlled("the Y block is applied to"),
  CZ: controlled("the Z block is applied to"),
  CH: controlled("the H block is applied to"),
  "CP(λ)": controlled("the phase shift is applied to"),
  "CRX(θ)": controlled("the X rotation is applied to"),
  "CRY(θ)": controlled("the Y rotation is applied to"),
  "CRZ(θ)": controlled("the Z rotation is applied to"),
  SWAP: {
    hint: "Exchanges two qubits",
    text: "Exchanges the states of two qubits: afterwards, the first one has the state of the second one and the other way round.",
  },
  Toffoli: {
    hint: "If the top and middle qubits are 1, the bottom one flips. Otherwise, nothing happens.",
    text: "Works on three qubits, two controls (top and middle) and a target (bottom). The target is only flipped if both controls are 1, like an AND in classical computing. Otherwise, nothing happens.",
  },
  CSWAP: {
    hint: "If the top qubit is 1, the two lower ones are exchanged. If it is 0, nothing happens.",
    text: "Works on three qubits, a control (top) and two targets (below). The two targets are only exchanged if the control is 1. If it is 0, nothing happens.",
  },
  Measurement: {
    hint: "Reads out the result as 0 or 1",
    text: "Reads out the qubits. Every qubit becomes either 0 or 1, and its superposition is lost. Because the result can be random, a circuit is run many times (shots) to see how often each result appears. Without a measurement you do not get a result.",
  },
  "Prepare State": {
    hint: "Starts with a well-known state",
    text: "Gives you qubits that are already in a well-known state, so you do not have to build it from single blocks. A Bell state, for example, consists of two entangled qubits.",
  },
  "Basis Encoding": {
    hint: "Uses one qubit per binary digit",
    text: "Writes a number in binary and uses one qubit per digit. The number 5 is 101 in binary, so it needs three qubits: 1, 0 and 1. Connect a data block with the number.",
  },
  "Encode Value": {
    hint: "You choose how it is stored",
    text: "Quantum computers work with qubits, not with ordinary numbers. This block turns your data into qubits. Connect a data block and choose an encoding type. “Store a Number Bit by Bit” is the easiest one for a single whole number.",
  },
  "Custom Encoding": {
    hint: "Runs your own code",
    text: "Use this block if none of the other encodings fits your data. Connect a data block and add your own code under Properties. The code decides how the numbers are written into the qubits. For a first try, “Store a Number Bit by Bit” or “Store Numbers as Angles” is easier, because they need no code.",
  },
  "Custom Quantum Operator": {
    hint: "Runs your own quantum code",
    text: "An empty block for a quantum step that you write yourself. It takes qubits, changes them with your code and passes them on. Add the code under Properties as a QASM or Python file. Right-click the block if you need more inputs or outputs.",
  },
  "Custom Classical Operator": {
    hint: "Runs your own Python code on normal data",
    text: "An empty block for a normal calculation without qubits, for example to prepare data or to evaluate measurement results. Add a Python file under Properties. Right-click the block if you need more inputs or outputs.",
  },
  "Angle Encoding": {
    hint: "Uses one qubit per number",
    text: "Uses one qubit per number and turns it by an angle that depends on the number. Connect a data block with a list of numbers.",
  },
  "Matrix Encoding": {
    hint: "Makes a matrix usable on qubits",
    text: "Turns a matrix into an operation that changes qubits. Connect the matrix as an Array and, if you like, the qubits that should be changed. Without them, the block uses new qubits that start as 0. The time sets how strongly the operation acts.",
  },
  "Amplitude Encoding": {
    hint: "8 numbers fit into 3 qubits",
    text: "Stores a list of numbers in how likely the different results are. This needs only few qubits: 8 numbers fit into 3 qubits. Connect a data block with a list of numbers.",
  },
  Splitter: {
    hint: "Splits qubits into groups",
    text: "Divides a group of qubits (a register), so that you can connect different blocks to the parts.",
  },
  Merger: {
    hint: "Joins qubits into one group",
    text: "Joins several qubits into one group (a register), for example to measure all of them with one block.",
  },
  QFT: {
    hint: "Finds repeating patterns",
    text: "The Quantum Fourier Transform turns repeating patterns in a quantum state into states that can be measured. It is a building block of larger algorithms, e.g. for factoring numbers.",
  },
  "Inverse QFT": {
    hint: "Undoes the QFT",
    text: "Undoes the Quantum Fourier Transform: it turns frequencies back into the values they came from. Many algorithms use it as the last step before the measurement.",
  },
  "Grover Oracle": {
    hint: "Marks the entries you search for",
    text: "Marks the entries you are looking for, without showing them yet. In a search, it comes after a block that starts with all entries equally likely (“Choose a Start State” with “Start with All Values”) and before “Emphasize Marked Target(s)”.",
  },
  "Grover Diffuser": {
    hint: "Makes the marked entries more likely",
    text: "Makes the marked entries more likely and all others less likely. Always place it directly after “Mark the Target(s)” and repeat both together: for one searched entry, once for 4 entries, twice for 8 and three times for 16. More repetitions make the result worse again.",
  },
  "Deutsch-Jozsa": {
    hint: "Checks if a function is constant or balanced",
    text: "Checks whether a function always gives the same result (constant) or gives 0 for one half of the inputs and 1 for the other half (balanced). A single call of the function is enough.",
  },
  "Grover's Search Algorithm": {
    hint: "Finds an entry in unsorted data",
    text: "Searches for entries in an unsorted list. It starts with all entries equally likely and makes the searched ones more likely step by step, so that a measurement most likely shows one of them.",
  },
  "If-Then-Else": {
    hint: "Does something only if a condition is met",
    text: "Runs the blocks in the upper part if the condition is met, and the blocks in the lower part otherwise. The condition usually checks a measurement result.",
  },
  Repeat: {
    hint: "Runs blocks several times",
    text: "Runs the blocks inside it several times in a row.",
  },
  bit: { hint: "0 or 1", text: "A classical value that is either 0 or 1." },
  boolean: {
    hint: "True or false",
    text: "A classical value that is either true or false.",
  },
  Number: {
    hint: "A single number",
    text: "A single classical number. Connect it to an encoding block to use it in the quantum part.",
  },
  Array: {
    hint: "A list of numbers",
    text: "A list of classical values, separated by commas. Connect it to an encoding block to use it in the quantum part.",
  },
};

/** Explanation of a block for beginners, null if there is none. */
export function simpleExplanation(
  label: string | undefined,
): SimpleExplanation | null {
  return label && Object.hasOwn(SIMPLE_EXPLANATIONS, label)
    ? SIMPLE_EXPLANATIONS[label]
    : null;
}

/** Explanation of a block on the canvas, with the values that its controls must have. */
export function simpleNodeText(data: Node["data"]): string | undefined {
  const text = simpleExplanation(data?.label)?.text;
  const values = controlValues(data ?? {});
  if (!text || !values.includes("0")) return text;
  if (values.length > 1) {
    return text.replace(
      "both controls are 1, like an AND in classical computing",
      `the first control is ${values[0]} and the second control is ${values[1]}`,
    );
  }
  return text
    .replace("the control is 1", "the control is 0")
    .replace("results are always equal", "results are always different")
    .replace("If it is 0, nothing", "If it is 1, nothing");
}

/** Blocks that contain a complete circuit, so no further gate is needed. */
const ALGORITHMS = new Set<string>([
  consts.QAOANode,
  consts.VQENode,
  consts.QUBONode,
  consts.GroverNode,
  consts.DeutschJozsaNode,
  consts.AlgorithmNode,
]);

const isQubit = ({ type, data }: Node) =>
  type === consts.QubitNode ||
  type === consts.AncillaNode ||
  type === consts.StatePreparationNode ||
  ALGORITHMS.has(type ?? "") ||
  (type === consts.GateNode && data?.label === consts.qubitLabel);

/** Identifies the content of a model, regardless of its layout and selection. */
export const modelFingerprint = (nodes: Node[], edges: Edge[]): string =>
  JSON.stringify([
    nodes.map(({ id, type, data, parentNode }) => [id, type, data, parentNode]),
    edges.map(({ source, sourceHandle, target, targetHandle }) => [
      source,
      sourceHandle,
      target,
      targetHandle,
    ]),
  ]);

/** Steps of a first circuit that the model on the canvas already contains. */
export function firstCircuitProgress(nodes: Node[], edges: Edge[]) {
  const connected = new Set(edges.map((edge) => edge.target));
  return {
    isEmpty: nodes.length === 0,
    hasQubit: nodes.some(isQubit),
    // state preparations and algorithms already change the qubits
    hasGate: nodes.some(
      (node) =>
        node.type === consts.StatePreparationNode ||
        ALGORITHMS.has(node.type ?? "") ||
        (node.type !== consts.MeasurementNode &&
          node.type !== consts.DataTypeNode &&
          !isQubit(node) &&
          connected.has(node.id)),
    ),
    hasMeasurement: nodes.some(
      (node) => node.type === consts.MeasurementNode && connected.has(node.id),
    ),
  };
}
