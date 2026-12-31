import { Edge } from "@xyflow/react";

export const initialEdges: Edge[] = [];

export const initialNodes: Node[] = [];

export enum HistoryAction {
  AddNode = "addNode",
  RemoveNode = "removeNode",
  AddEdge = "addEdge",
  RemoveEdge = "removeEdge",
  MoveNode = "moveNode",
}

// supported modeling constructs
export const DataTypeNode = "dataTypeNode";
export const GateNode = "gateNode";
export const QFTNode = "qftNode";
export const InverseQFTNode = "inverseQftNode";
export const MCMTGateNode = "mcmt-gate";
export const AlgorithmNode = "algorithmNode";
export const ClassicalAlgorithmNode = "classicalAlgorithmNode";
export const DeutschJozsaNode = "deutsch-jozsa";
export const UniversalOracleNode = "universal-oracle";
export const GroverDiffuserNode = "grover-diffuser";
export const GroverNode = "grover";
export const StatePreparationNode = "statePreparationNode";
export const MeasurementNode = "measurementNode";
export const AncillaNode = "ancillaNode";
export const QubitNode = "qubitNode";
export const QAOANode = "qaoa";
export const VQENode = "vqe";
export const QUBONode = "qubo";
export const ControlStructureNode = "controlStructureNode";
export const IfElseNode = "ifElseNode";
export const ClassicalOutputOperationNode = "classicalOutputOperationNode";
export const SplitterNode = "splitterNode";
export const MergerNode = "mergerNode";
export const OperatorNode = "quantumOperatorNode";
export const ClassicalOperatorNode = "classicalOperatorNode";
export const GroupNode = "groupNode";
export const PluginNode = "pluginNode";
export const EditableNode = "editableNode";

export const NodeTypes = [
  DataTypeNode,
  GateNode,
  AlgorithmNode,
  MCMTGateNode,
  ClassicalAlgorithmNode,
  DeutschJozsaNode,
  UniversalOracleNode,
  GroverDiffuserNode,
  GroverNode,
  StatePreparationNode,
  MeasurementNode,
  AncillaNode,
  QubitNode,
  QAOANode,
  VQENode,
  QUBONode,
  ControlStructureNode,
  IfElseNode,
  ClassicalOutputOperationNode,
  SplitterNode,
  MergerNode,
  OperatorNode,
  ClassicalOperatorNode,
  GroupNode,
  PluginNode,
  EditableNode,
];

export const quantumLabel = "Quantum ";

export const classicalLabel = "Classical ";
export const arithmeticOperatorLabel = "Arithmetic Operator";
export const bitwiseOperatorLabel = "Bitwise Operator";
export const minMaxOperatorLabel = "Min & Max Operator";
export const comparisonOperatorLabel = "Comparison Operator";

// categories of modeling constructs
export const boundaryNodes = "Boundary Elements";
export const circuitLevelNodes = "Circuit Primitives";
export const dataTypes = "Data Types";
export const controlStructureNodes = "Control Structure Elements";
export const operator = "Operators";
export const customOperators = "Custom Operators";

export const machineLearningNodes = "Machine Learning (ML) Elements";

export const templates = "Templates";

// handle prefix ensures correctness of edges
export const classicalHandle = "classicalHandle";
export const quantumHandle = "quantumHandle";
export const ancillaHandle = "ancillaHandle";
export const dirtyAncillaHandle = "dirtyAncillaHandle";

export const qubitLabel = "Qubit Circuit";

// colors for modeling constructs
export const quantumConstructColor = "rgba(105, 145, 210, 0.2)";
export const ancillaConstructColor = "rgba(83, 242, 71, 0.2)";
export const dirtyConstructColor = "rgba(50, 93, 48, 0.24)";
export const classicalConstructColor = "rgba(255, 165, 0, 0.2)";
export const controlFlowConstructColor = "rgba(183, 0, 255, 0.21)";

export const parameterized_one_qubit = ["RX(θ)", "RY(θ)", "RZ(θ)", "P(λ)"];

export const parameterized_two_qubit = ["CP(λ)", "CRX(θ)", "CRY(θ)", "CRZ(θ)"];

export const multi_parameterized_two_qubit = ["CU(θ,φ,λ,γ)"];

// Universal one-qubit gates and their ordered angles. The angles are stored
// comma separated in `data.parameter` (radians, e.g. "pi/2,0,pi").
export const u_gate_parameters: Record<string, string[]> = {
  "U1(λ)": ["λ"],
  "U2(φ,λ)": ["φ", "λ"],
  "U3(θ,φ,λ)": ["θ", "φ", "λ"],
};

export const non_parameterized_one_qubit = [
  "H",
  "T",
  "X",
  "Y",
  "Z",
  "S",
  "SX",
  "SDG",
  "TDG",
  "I",
];

export const non_parameterized_two_qubit = ["CNOT", "SWAP", "CY", "CZ", "CH"];

export const multi_qubit_gates = [
  "Toffoli",
  "CSWAP",
  "CRX(θ)",
  "CRZ(θ)",
  "CRY(θ)",
  ...non_parameterized_two_qubit,
];

export const quantum_types = [
  StatePreparationNode,
  MeasurementNode,
  QubitNode,
  GateNode,
  OperatorNode,
  AlgorithmNode,
  SplitterNode,
  MergerNode,
];

// templates
export const qaoa = "QAOA";
export const grover = "Grover's Algorithm";
export const hadamard_test_real_part = "Hadamard Test (Real Part)";
export const hadamard_test_imaginary_part = "Hadamard Test (Imaginary Part)";
export const swap_test = "SWAP Test";
export const quantum_k_means = "Quantum K-Means";
export const custom_template = "Custom Template";

// localStorage keys
export const TEMPLATE_STORAGE_KEY = "custom-flow-templates";
