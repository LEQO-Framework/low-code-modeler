import { useStore } from "@/config/store";
import {
  AlgorithmNode,
  AncillaNode,
  ClassicalAlgorithmNode,
  ClassicalOperatorNode,
  ClassicalOutputOperationNode,
  ControlStructureNode,
  DataTypeNode,
  DeutschJozsaNode,
  EditableNode,
  GateNode,
  GroverDiffuserNode,
  GroverNode,
  IfElseNode,
  InverseQFTNode,
  MCMTGateNode,
  MeasurementNode,
  MergerNode,
  OperatorNode,
  PluginNode,
  QAOANode,
  VQENode,
  QUBONode,
  QFTNode,
  QubitNode,
  SplitterNode,
  StatePreparationNode,
  UniversalOracleNode,
  parameterized_one_qubit,
  parameterized_two_qubit,
  multi_parameterized_two_qubit,
  multi_qubit_gates,
  non_parameterized_one_qubit,
  non_parameterized_two_qubit,
  qubitLabel,
} from "@/constants";
import { ArrowLeft } from "lucide-react";
import { detectImplementationLanguage } from "@/backend";
import { simpleNodeText } from "@/lib/explorer";
import { useMixedView } from "@/lib/mixedView";
import { controlValues } from "@/lib/controlValue";
import { CustomOperatorImplementation } from "./customOperatorImplementation";
import { PhaseGuide } from "./phaseGuide";
import { useEffect, useState } from "react";
import { Node } from "reactflow";
import { shallow } from "zustand/shallow";

const NODE_EXPLANATIONS: Record<string, string> = {
  [QFTNode]:
    "Applies the Quantum Fourier Transform (QFT), which converts a quantum state into its frequency representation. It is commonly used in algorithms such as phase estimation and factoring.",

  [InverseQFTNode]:
    "Applies the inverse Quantum Fourier Transform (QFT), converting a state back from its frequency representation.",

  [MCMTGateNode]:
    "Applies a gate to one or more target qubits only if all control qubits are in the |1⟩ state. Configure the number of control and target qubits and select the gate matrix.",

  [AlgorithmNode]:
    "Runs a custom quantum algorithm defined in a QASM or Python file. For more inputs or outputs, right click on the block.",

  [ClassicalAlgorithmNode]:
    "Runs a custom classical algorithm defined in a Python file. For more inputs or outputs, right click on the block.",

  [DeutschJozsaNode]:
    "Implements the Deutsch-Jozsa algorithm, which determines whether a function always returns the same value or returns different values for half of its inputs. Select the input size and the function type.",

  [UniversalOracleNode]:
    "Marks selected quantum states for use in quantum algorithms such as Grover's search. Choose whether to flip qubits or apply phase flips, then select the states to mark.",

  [GroverDiffuserNode]:
    "Applies Grover's diffusion operator, increasing the probability of measuring the marked states during Grover's search algorithm.",

  [GroverNode]:
    "Implements Grover's search algorithm, which searches an unsorted set of elements faster than a classical algorithm. Select the number of qubits and the elements to search for.",

  [QAOANode]:
    "Implements the Quantum Approximate Optimization Algorithm (QAOA), which finds approximate solutions to optimization problems. Select the problem, provide the input data, choose an optimizer, and set the number of layers.",

  [VQENode]:
    "Implements the Variational Quantum Eigensolver (VQE), which finds the lowest energy of a Hamiltonian. Enter a Hamiltonian or select a graph problem and provide its edges, choose an ansatz and an optimizer, and set the number of layers.",

  [QUBONode]:
    "Solves a quadratic unconstrained binary optimization (QUBO) problem: it searches for the values 0 or 1 of the variables that minimize or maximize x^T Q x. Connect the matrix Q. LEQO selects the algorithm (QAOA or VQE) and its number of layers when the model is transformed, or you choose them.",

  [MeasurementNode]:
    "Measures a quantum register, converting its quantum state into classical measurement results. Select the measurement basis if required.",

  [AncillaNode]:
    "Creates one or more ancilla qubits. Ancilla qubits are temporary helper qubits used during quantum computations.",

  [QubitNode]:
    "Creates a quantum register. Set the size (number of qubits) in the output register.",

  [SplitterNode]:
    "Splits a quantum register into separate registers according to a OpenQASM definition. Set the number of outputs in the 'Outputs' field or right click on the node to add more outputs.",

  [MergerNode]:
    "Merges quantum registers into a single register according to a OpenQASM definition. Set the number of inputs in the 'Inputs' field or right click on the node to add more inputs.",

  [OperatorNode]: "Applies one or more quantum gates to the selected qubits.",

  [ClassicalOutputOperationNode]:
    "Performs an operation on classical measurement results before passing them to the next node.",

  [IfElseNode]:
    "Executes different branches depending on whether a specified condition is true or false.",

  [ControlStructureNode]:
    "Controls the execution flow of the workflow, such as repeating or conditionally executing nodes.",

  [ClassicalOperatorNode]:
    "Performs classical operations on the input and returns classical output.",

  [PluginNode]: "Executes functionality provided by the plugin.",

  [EditableNode]:
    "A customizable node that can be configured to perform user-defined operations.",
};

const GATE_EXPLANATIONS: Record<string, string> = {
  [parameterized_one_qubit[0]]: "X-axis rotation by an angle (rad or deg).",

  [parameterized_one_qubit[1]]: "Y-axis rotation by an angle (rad or deg).",

  [parameterized_one_qubit[2]]: "Z-axis rotation by an angle (rad or deg).",

  [parameterized_one_qubit[3]]:
    "Applies a phase shift of an angle (rad or deg) to the |1⟩ state.",

  [parameterized_two_qubit[0]]:
    "If control qubit is in state |1⟩, applies a phase shift of an angle (rad or deg) to the |1⟩ state.",

  [parameterized_two_qubit[1]]:
    "If control qubit is in state |1⟩, apply X-axis rotation by an angle (rad or deg).",

  [parameterized_two_qubit[2]]:
    "If control qubit is in state |1⟩, apply Y-axis rotation by an angle (rad or deg).",

  [parameterized_two_qubit[3]]:
    "If control qubit is in state |1⟩, apply Z-axis rotation by an angle (rad or deg).",

  ["CU"]:
    "If control qubit is in state |1⟩, apply the U-gate. Set the matrix for the U-gate in the 'Matrix' field.",

  ["U1(λ)"]:
    "Universal gate U1(λ): applies a phase shift of λ (rad) to the |1⟩ state.",

  ["U2(φ,λ)"]:
    "Universal gate U2(φ,λ) = U3(π/2,φ,λ) with the angles φ and λ (rad).",

  ["U3(θ,φ,λ)"]:
    "Universal gate U3(θ,φ,λ): general single-qubit rotation with the angles θ, φ and λ (rad).",

  [non_parameterized_one_qubit[0]]:
    "Creates superposition by applying a Hadamard transform.",

  [non_parameterized_one_qubit[1]]: "Applies a π/4 phase shift.",

  [non_parameterized_one_qubit[2]]: "Flips |0⟩ and |1⟩ states.",

  [non_parameterized_one_qubit[3]]: "Applies a π rotation around the Y-axis.",

  [non_parameterized_one_qubit[4]]: "Applies a π phase flip to the |1⟩ state.",

  [non_parameterized_one_qubit[5]]:
    "Applies a π/2 phase shift to the |1⟩ state.",

  [non_parameterized_one_qubit[6]]:
    "Creates superposition by applying a π/2 rotation around the X-axis.",

  [non_parameterized_one_qubit[7]]:
    "Inverse S gate; removes a π/2 phase shift.",

  [non_parameterized_one_qubit[8]]:
    "Inverse T gate; removes a π/4 phase shift.",

  [non_parameterized_one_qubit[9]]: "Leaves the qubit state unchanged.",

  [non_parameterized_two_qubit[0]]:
    "If control qubit is in state |1⟩, flips |0⟩ and |1⟩ states of the target qubit.",

  [non_parameterized_two_qubit[1]]: "Swaps the states of two qubits.",

  [non_parameterized_two_qubit[2]]:
    "If control qubit is in state |1⟩, applies a π rotation around the Y-axis to the target qubit.",

  [non_parameterized_two_qubit[3]]:
    "If control qubit is in state |1⟩, applies a π phase flip to the |1⟩ state of the target qubit.",

  [non_parameterized_two_qubit[4]]:
    "If control qubit is in state |1⟩, applies the H gate to the target qubit.",

  [multi_qubit_gates[0]]:
    "If both control qubits are in state |1⟩, flips |0⟩ and |1⟩ states of the target qubit.",

  [multi_qubit_gates[1]]:
    "If control qubit is in state |1⟩, swaps the states of the two target qubits.",

  [qubitLabel]: "Represents an individual qubit in the circuit.",
};

const DATA_TYPE_EXPLANATIONS: Record<string, string> = {
  ["bit"]: "Binary value (0 or 1).",
  ["boolean"]: "True or false value.",
  ["Number"]: "Numeric value.",
  ["Array"]: "List of values, separated by a comma.",
  ["File"]:
    "Data loaded from a file. Specify the file path in the 'Value' field.",
  ["String"]: "Text data.",
};

const STATE_PREPERATION_EXPLANATIONS: Record<string, string> = {
  ["Basis Encoding"]:
    "Takes a classical value, converts it into a binary representation, and uses each binary position to determine the state of a corresponding qubit. In other words, each qubit represents one binary digit (0 or 1). The conversion uses the configured decimal precision.",

  ["Custom Encoding"]:
    "Maps classical values to quantum states using a user-defined implementation.",

  ["Angle Encoding"]:
    "Encodes an array of classical values into a quantum state using rotation gates. For each input value xi, the corresponding qubit is rotated by RY(2xi).",

  ["Amplitude Encoding"]:
    "Encodes an array of numerical values into the amplitudes of a quantum state. It can represent many values using relatively few qubits, but preparing the state can require a deeper quantum circuit.",

  ["Matrix Encoding"]:
    "Represents a matrix A as the quantum operation U = e^(-iHt). If A is Hermitian (for real numbers: symmetric), H is A. Otherwise, H is the larger matrix [[0, A], [A†, 0]], which needs one more qubit. U is applied to the connected register, or to new qubits in |0⟩ if none is connected. The circuit can become very deep for large matrices.",
  
  ["Schmidt Decomposition"]:
    "Prepares a quantum state with the given amplitudes by means of its Schmidt decomposition.",

  ["Prepare State"]:
    "Initializes the quantum register in a predefined quantum state, such as a basis state, Bell state, GHZ state or W state. Specify size if the state is not a Bell state.",
};

const ENCODE_VALUE_EXPLANATION =
  "Encodes a classical value into a quantum state. The selected encoding type determines how the value is represented by the qubits.";

/**
 * Label under which the explanations of a node are stored. "Encode Value" is explained by its
 * selected encoding, which older models store in the short form "matrix".
 */
const explanationLabel = (node: Node): string => {
  const { label, encodingType } = node.data ?? {};
  if (label !== "Encode Value" || typeof encodingType !== "string") {
    return label;
  }
  const [name] = encodingType.toLowerCase().split(" ");
  return (
    Object.keys(STATE_PREPERATION_EXPLANATIONS).find(
      (encoding) => encoding.toLowerCase().split(" ")[0] === name,
    ) ?? label
  );
};

interface NodeInputOutputExplanation {
  input?: string;
  output?: string;
}

const CLASSIFIER_OUTPUT = "The predicted label of each entry in the test data.";

const CLASSIFIER: NodeInputOutputExplanation = {
  input: "Training data with its labels, and test data.",
  output: CLASSIFIER_OUTPUT,
};

const SUPPORT_VECTOR_MACHINE: NodeInputOutputExplanation = {
  input: "Training data and test data, each with its labels.",
  output: CLASSIFIER_OUTPUT,
};

const CLASSIFIER_WITH_TEST_LABELS: NodeInputOutputExplanation = {
  input:
    "Training data and test data, each with its labels, and optionally the number of epochs.",
  output: CLASSIFIER_OUTPUT,
};

const INPUT_OUTPUT_EXPLANATIONS: Record<string, NodeInputOutputExplanation> = {
  ["Encode Value"]: {
    input: "A classical value to encode.",
    output: "A quantum register that represents the encoded value.",
  },

  ["Basis Encoding"]: {
    input:
      "A classical numeric value or classical data that can be represented as binary.",
    output:
      "A quantum register whose qubits represent the binary digits of the encoded value.",
  },

  ["Angle Encoding"]: {
    input: "An array of classical numeric values.",
    output:
      "A quantum register whose qubits encode the input values using rotation angles.",
  },

  ["Amplitude Encoding"]: {
    input: "An array of numerical values to be encoded as quantum amplitudes.",
    output: "A quantum state whose amplitudes represent the input values.",
  },

  ["Custom Encoding"]: {
    input:
      "Classical data provided to the user-defined encoding implementation.",
    output: "A quantum state produced by the custom encoding implementation.",
  },

  ["Matrix Encoding"]: {
    input:
      "A matrix with 2^n rows and columns as an array, row by row. Optionally the quantum register to which the operation is applied: n qubits if the matrix is Hermitian, n + 1 otherwise.",
    output: "The quantum register after the operation e^(-iHt).",
  },

  ["Schmidt Decomposition"]: {
    input:
      "An array of numerical values describing the amplitudes of the quantum state.",
    output:
      "A quantum state prepared from the Schmidt decomposition of the input values.",
  },

  ["Prepare State"]: {
    output: "A quantum register initialized in the selected state.",
  },

  ["Measurement"]: {
    input: "A quantum register to be measured.",
    output:
      "Two outputs: the classical results (0 or 1 for each measured qubit), and the quantum register after the measurement.",
  },

  ["Quantum Arithmetic Operator"]: {
    input: "Two quantum registers that contain numbers.",
    output: "A quantum register with the result of the selected operation.",
  },

  ["Quantum Comparison Operator"]: {
    input: "Two quantum registers to compare.",
    output:
      "A quantum result that is 1 if the comparison is true, and 0 otherwise.",
  },

  ["Quantum Min & Max Operator"]: {
    input: "The quantum values to compare.",
    output: "A quantum register with the smallest or largest value.",
  },

  ["Quantum Bitwise Operator"]: {
    input: "Two quantum registers, or one for the operator NOT (~).",
    output:
      "A quantum register with the result of the operation for each qubit.",
  },

  ["Classical Arithmetic Operator"]: {
    input: "Two classical numbers.",
    output: "The result of the selected operation.",
  },

  ["Classical Comparison Operator"]: {
    input: "Two classical values to compare.",
    output: "True if the comparison is true, and false otherwise.",
  },

  ["Classical Min & Max Operator"]: {
    input: "An array of numbers.",
    output: "The smallest or largest number of the array.",
  },

  ["Classical Bitwise Operator"]: {
    input: "Two classical bit values, or one for the operator NOT (~).",
    output: "The result of the operation for each bit.",
  },

  ["If-Then-Else"]: {
    input:
      "The classical values used in the condition, and the data that the branches work on.",
    output:
      "The results of the branch that was executed: Then if the condition is true, Else otherwise.",
  },

  ["Repeat"]: {
    input:
      "The classical values used in the condition, and the data that the repeated blocks work on.",
    output: "The results after the last repetition.",
  },

  ["Quantum Clustering"]: {
    input: "A file with the data points to group.",
    output: "The cluster to which each data point belongs.",
  },

  ["Classical Clustering"]: {
    input: "A file with the data points to group.",
    output: "The cluster to which each data point belongs.",
  },

  ["Quantum Neural Network"]: CLASSIFIER_WITH_TEST_LABELS,
  ["Quantum K-Nearest Neighbours"]: {
    input:
      "Training data with its labels, test data, and the number k of neighbours to consider.",
    output: CLASSIFIER_OUTPUT,
  },
  ["Quantum Parzen Windows"]: {
    input:
      "Training data with its labels, test data (its labels are optional), the variant, and the window size.",
    output: CLASSIFIER_OUTPUT,
  },
  ["Variational Quantum Classifier"]: CLASSIFIER,
  ["Support Vector Machine"]: SUPPORT_VECTOR_MACHINE,
  ["Quantum Support Vector Machine"]: SUPPORT_VECTOR_MACHINE,

  ["Quantum Kernel Estimator"]: {
    input: "A file with the data points, and optionally the feature map.",
    output:
      "The kernel matrix, which contains the similarity of each pair of data points.",
  },

  ["Hybrid Autoencoder"]: {
    input:
      "The data points for training and the settings of the training, and optionally data points for testing.",
    output: "The data points with fewer dimensions.",
  },

  ["Neural Network"]: {
    input: "Training data with its labels.",
    output: "The trained model.",
  },

  ["QAOA Ansatz"]: {
    input:
      "The graph edges defining the optimization problem, or the clauses for Max-2-SAT. The start values gamma and beta for each layer are optional.",
    output:
      "A quantum state encoding an approximate solution to the optimization problem.",
  },

  ["VQE Ansatz"]: {
    input:
      "The edges (or clauses for Max-2-SAT) of a graph problem, and the start angles of the rotation gates (optional). Without start angles, all angles start at 0.5.",
    output:
      "A quantum state approximating the state with the lowest energy.",
  },

  ["QUBO Solver"]: {
    input:
      "The square matrix Q of the QUBO as an array like [[-1, 2], [0, -1]]. Q[i][j] and Q[j][i] are added.",
    output:
      "A quantum state approximating the best solution. Qubit i is variable i of the QUBO.",
  },

  ["Grover Oracle"]: {
    input: "The quantum register whose elements are marked.",
    output:
      "The same quantum register. In phase mode, the marked elements have the opposite sign. In Boolean mode, a helper qubit inside the block is flipped for them.",
  },
};

type ExperienceLevel = "explorer" | "pioneer";

const EXPERIENCE_LEVEL_ORDER: Record<ExperienceLevel, number> = {
  explorer: 0,
  pioneer: 1,
};

const normalizeExperienceLevel = (level: unknown): ExperienceLevel => {
  const normalized = String(level ?? "")
    .trim()
    .toLowerCase();

  if (
    normalized === "advanced" ||
    normalized === "expert" ||
    normalized === "pioneer"
  ) {
    return "pioneer";
  }

  return "explorer";
};

interface PropertyDescription {
  description: string;
  /** Label of the field for beginners, if it differs from the technical term. */
  beginnerName?: string;
  minExperienceLevel?: ExperienceLevel;
}

/** Optional settings shared by all custom operators (Properties tab, Implementation section). */
const CUSTOM_OPERATOR_OPTIONAL_PROPERTIES: Record<string, PropertyDescription> = {
  "API Connector": {
    description:
      "Instead of an implementation file, calls an external service via HTTP. Configure method, headers, URL, the payload built from the classical inputs, and how the outputs are extracted from the response.",
    minExperienceLevel: "explorer",
  },
  Requirements: {
    description:
      "Python dependencies of the implementation (e.g. a requirements.txt). They are installed in the service container; packages imported in the code are detected automatically.",
    minExperienceLevel: "explorer",
  },
  "Environment Variables": {
    description:
      "Environment variables of the service container (NAME=VALUE lines, e.g. a .env file), readable in the code with os.environ. They are stored in the deployment model, so do not use them for secrets.",
    minExperienceLevel: "explorer",
  },
};

interface PropertyExplanationGroup {
  required?: Record<string, PropertyDescription>;
  optional?: Record<string, PropertyDescription>;
}

const PROPERTIES_EXPLANATIONS: Record<string, PropertyExplanationGroup> = {
  ["Basis Encoding"]: {
    optional: {
      maxError: {
        description:
          "Determines how far a numeric value may be off when converting it into its binary representation. The value must be above 0 and at most 1. A smaller value allows more fractional digits to be represented. If empty, the digits after the decimal point are kept.",
        minExperienceLevel: "explorer",
      },

      implementation: {
        description:
          "Provides an optional custom implementation for the encoding operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Angle Encoding"]: {
    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation for the encoding operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Amplitude Encoding"]: {
    optional: {
      maxError: {
        description:
          "Defines the allowed error bound for the amplitude encoding. The value must be between 0 and 1. A smaller value requires a more accurate encoding. If empty or 0, the encoding is exact.",
        minExperienceLevel: "explorer",
      },

      implementation: {
        description:
          "Provides an optional custom implementation for the encoding operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Matrix Encoding"]: {
    optional: {
      time: {
        description:
          "The time t for which the operation e^(-iHt) is applied. The value must be above 0 and is usually small. Default: 1.",
        minExperienceLevel: "explorer",
      },

      implementation: {
        description:
          "Provides an optional custom implementation for the encoding operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Schmidt Decomposition"]: {
    optional: {
      maxError: {
        description:
          "Defines the allowed error bound for the Schmidt decomposition. The value must be between 0 and 1. A smaller value requires a more accurate encoding. If empty or 0, the encoding is exact.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Custom Encoding"]: {
    required: {
      implementation: {
        description:
          "Defines the implementation used to map the classical input data to the desired quantum state.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Prepare State"]: {
    required: {
      quantumStateName: {
        beginnerName: "Start State",
        description:
          "Specifies the predefined quantum state used to initialize the quantum register.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation for preparing the quantum state.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["RX(θ)"]: {
    required: {
      "Parameter ϕ": {
        description: "Specifies the rotation angle applied around the X-axis.",
      },
      "Parameter Type": {
        description:
          "Specifies whether the parameter is interpreted in degrees or radians. The selected conversion is applied once when the parameter type is switched.",
      },
    },
  },

  ["RY(θ)"]: {
    required: {
      "Parameter ϕ": {
        description: "Specifies the rotation angle applied around the Y-axis.",
      },
      "Parameter Type": {
        description:
          "Specifies whether the parameter is interpreted in degrees or radians. The selected conversion is applied once when the parameter type is switched.",
      },
    },
  },

  ["RZ(θ)"]: {
    required: {
      "Parameter ϕ": {
        description: "Specifies the rotation angle applied around the Z-axis.",
      },
      "Parameter Type": {
        description:
          "Specifies whether the parameter is interpreted in degrees or radians. The selected conversion is applied once when the parameter type is switched.",
      },
    },
  },

  ["CRX(θ)"]: {
    required: {
      "Parameter ϕ": {
        description:
          "Specifies the rotation angle applied around the X-axis if the control qubit is 1.",
      },
      "Parameter Type": {
        description:
          "Specifies whether the parameter is interpreted in degrees or radians. The selected conversion is applied once when the parameter type is switched.",
      },
    },
  },

  ["CRY(θ)"]: {
    required: {
      "Parameter ϕ": {
        description:
          "Specifies the rotation angle applied around the Y-axis if the control qubit is 1.",
      },
      "Parameter Type": {
        description:
          "Specifies whether the parameter is interpreted in degrees or radians. The selected conversion is applied once when the parameter type is switched.",
      },
    },
  },

  ["CRZ(θ)"]: {
    required: {
      "Parameter ϕ": {
        description:
          "Specifies the rotation angle applied around the Z-axis if the control qubit is 1.",
      },
      "Parameter Type": {
        description:
          "Specifies whether the parameter is interpreted in degrees or radians. The selected conversion is applied once when the parameter type is switched.",
      },
    },
  },
  ["Custom Classical Operator"]: {
    required: {
      implementation: {
        description:
          "Defines the custom implementation executed by the classical operator.",
        minExperienceLevel: "explorer",
      },
    },
    optional: CUSTOM_OPERATOR_OPTIONAL_PROPERTIES,
  },

  ["Custom Quantum Operator"]: {
    required: {
      implementation: {
        description:
          "Defines the custom implementation executed by the quantum operator.",
        minExperienceLevel: "explorer",
      },
    },
    optional: CUSTOM_OPERATOR_OPTIONAL_PROPERTIES,
  },

  ["Quantum Arithmetic Operator"]: {
    required: {
      operator: {
        description:
          "Specifies the arithmetic operation that is applied to the input values.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the quantum operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Quantum Comparison Operator"]: {
    required: {
      operator: {
        description:
          "Specifies the comparison used to determine the relationship between input values.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the quantum operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Quantum Min & Max Operator"]: {
    required: {
      minMaxOperator: {
        description:
          "Determines whether the minimum or maximum value is selected from the input values.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the minimum or maximum operation.",
        minExperienceLevel: "pioneer",
      },
    },
  },

  ["Quantum Bitwise Operator"]: {
    required: {
      operator: {
        description:
          "Specifies the bitwise operation applied to the input values.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the bitwise operation.",
        minExperienceLevel: "pioneer",
      },
    },
  },

  ["CU"]: {
    required: {
      controlValue: {
        description:
          "Specifies the classical value that determines when the controlled U operation is activated.",
      },

      matrix: {
        description: "Defines the matrix used by the U-gate.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the controlled U operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["MCMT Gate"]: {
    required: {
      "Matrix U": {
        description:
          "Specifies the matrix of the quantum gate applied to the target qubits.",
      },

      "Number of Controls": {
        description:
          "Specifies the number of control qubits. The gate is applied to the target qubits when all control qubits are in the |1⟩ state.",
      },

      "Number of Targets": {
        description:
          "Specifies the number of target qubits to which the selected gate is applied.",
      },
    },
    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the MCMT Gate operation.",
        minExperienceLevel: "explorer",
      },
    },
  },
  ["bit"]: {
    required: {
      value: {
        description:
          "Specifies the binary value of the data. A bit can contain either 0 or 1.",
      },
    },
  },

  ["boolean"]: {
    required: {
      value: {
        description:
          "Specifies the logical value of the data. A Boolean can be either true or false.",
      },
    },
  },

  ["String"]: {
    required: {
      value: {
        description: "Specifies the text value stored by the data.",
      },
    },
  },

  ["File"]: {
    required: {
      value: {
        description:
          "Specifies the file path used to load the data from a file.",
      },
    },
  },

  ["Number"]: {
    required: {
      value: {
        description: "Specifies the numeric value stored by the data.",
      },
    },
  },

  ["Array"]: {
    required: {
      value: {
        description:
          "Specifies a list of values stored by the data. Values should be separated by commas.",
      },
    },
  },

  ["Measurement"]: {
    optional: {
      indices: {
        beginnerName: "Qubits to Read Out",
        description:
          "Specifies the indices that are measured from the input quantum register. If not specified, the whole register is measured.",
        minExperienceLevel: "explorer",
      },

      basis: {
        beginnerName: "Direction",
        description:
          "Specifies the measurement basis. Supported bases are X, Y, and Z. Enter one letter for all qubits or one per measured qubit, e.g. XYZ.",
        minExperienceLevel: "explorer",
      },

      implementation: {
        description:
          "Provides an optional custom implementation of the measurement operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["If-Then-Else"]: {
    required: {
      condition: {
        description:
          "Defines the condition used to select between the true and false branches.",
      },
    },
  },

  ["Repeat"]: {
    required: {
      condition: {
        description:
          "Defines the condition used to determine whether the controlled process section should execute.",
      },
    },
  },

  ["Quantum Clustering"]: {
    required: {
      variant: {
        description:
          "Specifies the quantum clustering variant used to perform the clustering operation.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the clustering operation.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Classical Clustering"]: {
    required: {
      algorithm: {
        description:
          "Specifies the classical clustering algorithm used to group the input data.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the clustering operation.",
        minExperienceLevel: "explorer",
      },
    },
  },
  ["Deutsch-Jozsa"]: {
    required: {
      "Number of Qubits": {
        description:
          "Specifies the number of input qubits used by the Deutsch-Jozsa algorithm.",
      },
      behaviorType: {
        description: "Specifies whether the function is constant or balanced.",
      },
      balancedMask: {
        beginnerName: "Deciding Bits (as a Number)",
        description:
          "Specifies the mask used to define the balanced function when the behavior type is set to balanced.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the Deutsch-Jozsa algorithm.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Grover's Search Algorithm"]: {
    required: {
      numberOfQubits: {
        description:
          "Specifies the number of qubits n. The search covers 2^n elements, e.g. 8 elements with 3 qubits.",
      },
      elementsToSearch: {
        description:
          "Specifies the elements that Grover's algorithm should search for.",
      },
    },

    optional: {
      iterations: {
        beginnerName: "Repetitions",
        description:
          "Specifies the number of Grover iterations to perform. If not provided, the algorithm computes the optimal number of Grover iterations.",
      },
      implementation: {
        description:
          "Provides an optional custom implementation of Grover's search algorithm.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["Grover Oracle"]: {
    required: {
      oracleMode: {
        beginnerName: "How to Mark",
        description:
          "Specifies how the oracle marks the selected elements: using a phase oracle or a Boolean oracle.",
      },
      markedElements: {
        beginnerName: "Element(s) to Search",
        description:
          "Specifies the elements that the oracle marks as solutions for the quantum algorithm.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the oracle.",
        minExperienceLevel: "explorer",
      },
    },
  },

  ["QAOA Ansatz"]: {
    required: {
      problem: {
        description:
          "Specifies the optimization problem to solve, such as MaxCut, Max-2-SAT, or graph coloring.",
      },
      optimizer: {
        description:
          "Specifies the classical optimizer used to optimize the QAOA parameters.",
      },
      "max. iterations": {
        description:
          "Specifies how often the optimizer runs the circuit at most. Automatic uses more iterations for larger problems.",
      },
      layers: {
        description:
          "Specifies the number of QAOA layers (p) used in the circuit.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the QAOA algorithm.",
        minExperienceLevel: "explorer",
      },
    },
  },
  ["VQE Ansatz"]: {
    required: {
      problem: {
        description:
          "Specifies whether to solve a Hamiltonian entered in the block, or MaxCut, Max-2-SAT or graph coloring on the connected edges.",
      },
      hamiltonian: {
        description:
          "Specifies the Hamiltonian as a sum of weighted Pauli terms, such as 0.5*X0X1 - 1.0*Z0. The numbers after X, Y and Z are the qubits, starting at 0.",
      },
      qubits: {
        description: "Specifies the number of qubits of the Hamiltonian.",
      },
      layers: {
        description:
          "Specifies the number of layers. Each layer consists of a chain of CNOT gates followed by rotation gates.",
      },
      ansatz: {
        description:
          "Specifies the rotation gates of the circuit. Use Ry and Rz if a term contains an odd number of Y.",
      },
      optimizer: {
        description:
          "Specifies the classical optimizer used to optimize the angles.",
      },
      "max. iterations": {
        description:
          "Specifies how often the optimizer runs the circuit at most. Automatic uses more iterations for larger problems.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the VQE algorithm.",
        minExperienceLevel: "explorer",
      },
    },
  },
  ["QUBO Solver"]: {
    required: {
      goal: {
        description:
          "Specifies whether to search for the smallest or the largest value of x^T Q x.",
      },
      algorithm: {
        description:
          "Specifies the algorithm that solves the QUBO. Automatic lets LEQO select QAOA or VQE and the number of layers when the model is transformed. If a domain profile is active, only algorithms in the mappings of its blocks are selected.",
      },
      layers: {
        description:
          "Specifies the number of layers of QAOA or VQE, if you choose the algorithm yourself.",
      },
      optimizer: {
        description:
          "Specifies the classical optimizer used to optimize the angles of the selected algorithm.",
      },
      "max. iterations": {
        description:
          "Specifies how often the optimizer runs the circuit at most. Automatic uses more iterations for larger problems.",
      },
      "run on": {
        description:
          "Specifies where the circuit will run, for the automatic selection. For a quantum computer, algorithms with too many errors on the current devices are not selected.",
      },
    },

    optional: {
      implementation: {
        description:
          "Provides an optional custom implementation of the QUBO solver.",
        minExperienceLevel: "explorer",
      },
    },
  },
  [EditableNode]: {
    required: {
      implementation: {
        description:
          "Defines the custom implementation executed by the node. Custom operators require an implementation to perform their operation.",
        minExperienceLevel: "pioneer",
      },
    },
    optional: CUSTOM_OPERATOR_OPTIONAL_PROPERTIES,
  },
};

const isPropertyExplanationVisible = (
  property: PropertyDescription,
  experienceLevel: unknown,
): boolean => {
  if (!property.minExperienceLevel) {
    return true;
  }

  const currentLevel = normalizeExperienceLevel(experienceLevel);

  return (
    EXPERIENCE_LEVEL_ORDER[currentLevel] >=
    EXPERIENCE_LEVEL_ORDER[property.minExperienceLevel]
  );
};

const filterPropertyExplanationGroup = (
  group: PropertyExplanationGroup,
  experienceLevel: unknown,
): PropertyExplanationGroup => {
  const filterEntries = (entries: Record<string, PropertyDescription> = {}) =>
    Object.fromEntries(
      Object.entries(entries)
        .filter(([, property]) =>
          isPropertyExplanationVisible(property, experienceLevel),
        )
        .map(([name, property]) => [
          normalizeExperienceLevel(experienceLevel) === "explorer"
            ? (property.beginnerName ?? name)
            : name,
          property,
        ]),
    );

  return {
    required: filterEntries(group.required),
    optional: filterEntries(group.optional),
  };
};

const getPropertyExplanations = (
  selectedNode: Node | null,
  experienceLevel: unknown,
): PropertyExplanationGroup => {
  if (!selectedNode) {
    return {};
  }

  const label = explanationLabel(selectedNode);

  let explanations: PropertyExplanationGroup = {};

  if (label && PROPERTIES_EXPLANATIONS[label]) {
    explanations = PROPERTIES_EXPLANATIONS[label];
  } else if (
    selectedNode.type === EditableNode &&
    PROPERTIES_EXPLANATIONS[EditableNode]
  ) {
    explanations = PROPERTIES_EXPLANATIONS[EditableNode];
  }

  return filterPropertyExplanationGroup(explanations, experienceLevel);
};



/**
 * Returns the input/output explanation for the currently selected node.
 *
 * Some node types (quantum registers, classical data types, and gate
 * nodes) describe their input/output behavior structurally rather than
 * per-label, so those are handled first. Multi-control/multi-qubit gates
 * get an extra note that all inputs must be of the same size. Everything
 * else falls back to the per-label lookup table.
 */
export const getInputOutputExplanations = (
  selectedNode: Node | null,
): NodeInputOutputExplanation => {
  if (!selectedNode) {
    return {};
  }

  if (selectedNode.type === "groupNode") {
    return getGroupInputOutputExplanations(selectedNode);
  }

  const label = selectedNode.data?.label;

  // Quantum register / qubit array nodes: output only.
  if (selectedNode.type === QubitNode) {
    return {
      output: "A quantum register containing the specified number of qubits.",
    };
  }

  // Classical data type nodes: output only.
  if (selectedNode.type === DataTypeNode) {
    return {
      output: "The classical value defined for this data type.",
    };
  }
  if (selectedNode.type === SplitterNode) {
    return {
      input: "A quantum register of n qubits.",
      output: "n individual qubits, one output for each.",
    };
  }

  if (selectedNode.type === MergerNode) {
    return {
      input: "Two or more qubits or quantum registers.",
      output:
        "A single quantum register with the qubits of all inputs, in the order of the inputs.",
    };
  }

  if (selectedNode.type === DeutschJozsaNode) {
    return {
      output:
        "The input qubits after the algorithm. Measure them: if all results are 0, the function is constant, otherwise it is balanced.",
    };
  }

  if (selectedNode.type === GroverNode) {
    return {
      output:
        "A quantum register in which the searched elements are the most likely results. Measure it to read them out.",
    };
  }

  if (selectedNode.type === GroverDiffuserNode) {
    return {
      input:
        "A quantum register where the elements that need to be found are marked.",
      output:
        "A quantum register where the probability of the marked elements is amplified and others reduced.",
    };
  }

  if (selectedNode.type === AncillaNode) {
    return {
      output: "A quantum register of helper qubits.",
    };
  }

  if (selectedNode.type === AlgorithmNode) {
    return {
      input: "The quantum and classical values that your implementation needs.",
      output: "The quantum and classical results of your implementation.",
    };
  }

  if (selectedNode.type === ClassicalAlgorithmNode) {
    return {
      input: "The classical values that your implementation needs.",
      output: "The classical results of your implementation.",
    };
  }

  if (selectedNode.type === GateNode && label === qubitLabel) {
    return { output: "A single qubit in the state |0⟩." };
  }

  if (label === "SWAP") {
    return {
      input: "Two quantum states of the same size.",
      output: "The two quantum states with their places exchanged.",
    };
  }

  // Gate nodes: quantum state in, quantum state out. Multi-control /
  // multi-qubit gates additionally require same-sized inputs.
  if (
    selectedNode.type === GateNode ||
    selectedNode.type === QFTNode ||
    selectedNode.type === InverseQFTNode
  ) {
    if (label && (label === "CU" || multi_qubit_gates.includes(label))) {
      return {
        input:
          "Quantum states for the control and target qubits. All inputs must be of the same size.",
        output: "The quantum state after the gate has been applied.",
      };
    }

    return {
      input: "A quantum state.",
      output: "The quantum state after the gate has been applied.",
    };
  }

  if (selectedNode.type === MCMTGateNode) {
    return {
      input:
        "Quantum states for the control and target qubits. All inputs must be of the same size.",
      output: "The quantum state after the gate has been applied.",
    };
  }

  const explained = explanationLabel(selectedNode);
  if (explained && INPUT_OUTPUT_EXPLANATIONS[explained]) {
    return INPUT_OUTPUT_EXPLANATIONS[explained];
  }

  return {};
};

const formatPropertyName = (property: string): string => {
  return property
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (char) => char.toUpperCase());
};

interface PropertyInputOutputProps {
  input?: string;
  output?: string;
}

const PropertyInputOutput: React.FC<PropertyInputOutputProps> = ({
  input,
  output,
}) => {
  if (!input && !output) {
    return null;
  }

  return (
    <div className="mt-4 space-y-4">
      {input && (
        <div>
          <div className="font-semibold text-sm text-gray-700">Input</div>

          <div className="text-sm text-gray-600 mt-1 whitespace-pre-line">
            {input}
          </div>
        </div>
      )}

      {output && (
        <div>
          <div className="font-semibold text-sm text-gray-700">Output</div>

          <div className="text-sm text-gray-600 mt-1 whitespace-pre-line">
            {output}
          </div>
        </div>
      )}
    </div>
  );
};

interface PropertyExplanationsProps {
  properties: PropertyExplanationGroup;
}

const PropertyExplanations: React.FC<PropertyExplanationsProps> = ({
  properties,
}) => {
  const requiredEntries = Object.entries(properties.required ?? {});

  const optionalEntries = Object.entries(properties.optional ?? {});

  if (requiredEntries.length === 0 && optionalEntries.length === 0) {
    return null;
  }

  return (
    <div className="mt-4">
      {requiredEntries.length > 0 && (
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Required
          </div>

          <div className="mt-3 space-y-4">
            {requiredEntries.map(([property, details]) => (
              <div key={property}>
                <div className="font-semibold text-sm text-gray-700">
                  {formatPropertyName(property)}

                  <span className="font-normal text-xs text-gray-500 ml-1">
                    (Required)
                  </span>
                </div>

                <div className="text-sm text-gray-600 mt-1">
                  {details.description}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {optionalEntries.length > 0 && (
        <div className={requiredEntries.length > 0 ? "mt-6" : ""}>
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Optional
          </div>

          <div className="mt-3 space-y-4">
            {optionalEntries.map(([property, details]) => (
              <div key={property}>
                <div className="font-semibold text-sm text-gray-700">
                  {formatPropertyName(property)}

                  <span className="font-normal text-xs text-gray-500 ml-1">
                    (Optional)
                  </span>
                </div>

                <div className="text-sm text-gray-600 mt-1">
                  {details.description}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const getNodeMappings = (selectedNode: Node | null): string[] => {
  if (!selectedNode?.data?.mapping) {
    return [];
  }

  const mapping = selectedNode.data.mapping;

  if (Array.isArray(mapping)) {
    return mapping
      .flat(Infinity)
      .filter((value: unknown): value is string => typeof value === "string");
  }

  return [];
};

const getEditableNodeImplementationType = (
  selectedNode: Node | null,
): "quantum" | "classical" | null => {
  if (!selectedNode || selectedNode.type !== EditableNode) {
    return null;
  }

  const mappings = getNodeMappings(selectedNode).map((mapping) =>
    mapping.trim().toLowerCase(),
  );

  const hasCustomQuantumOperator = mappings.some(
    (mapping) =>
      mapping === "custom quantum operator" ||
      mapping.includes("custom quantum operator"),
  );

  const hasCustomClassicalOperator = mappings.some(
    (mapping) =>
      mapping === "custom classical operator" ||
      mapping.includes("custom classical operator"),
  );

  if (hasCustomQuantumOperator) {
    return "quantum";
  }

  if (hasCustomClassicalOperator) {
    return "classical";
  }

  return null;
};

/** Nodes whose explanation the user can adapt: custom operators and domain blocks. */
const isCustomExplanationNode = (node: Node | null): boolean =>
  node?.type === EditableNode ||
  node?.type === AlgorithmNode ||
  node?.type === ClassicalAlgorithmNode;

const GROUP_EXPLANATION =
  "A group bundles several nodes into one block that can be moved, locked and collapsed as a whole. " +
  "Its ports are the ports of the nodes inside it, each named after the node and port it stands for. " +
  "A group port and the port of the inner node are the same port, so only one of them can be connected.";

/** Explanation of a group: the description of its template, if it was made from one. */
const getGroupExplanation = (group: Node): string =>
  group.data?.description
    ? `${group.data.description}\n\n${GROUP_EXPLANATION}`
    : GROUP_EXPLANATION;

type GroupPortData =
  | string
  | { id: string; label?: string; description?: string };

/** The ports of a template group as a bullet list with what each one carries. */
const describeGroupPorts = (list: GroupPortData[]) =>
  list.length === 0
    ? "None."
    : list
        .map((port) =>
          typeof port === "string"
            ? "• " + port
            : `• ${port.label ?? port.id}${port.description ? ": " + port.description : ""}`,
        )
        .join("\n");

/** Inputs and outputs of a group: its fixed template ports, or its free inner ports. */
const getGroupInputOutputExplanations = (
  group: Node,
): NodeInputOutputExplanation => {
  const ports = group.data?.templatePorts as
    | { inputs: GroupPortData[]; outputs: GroupPortData[] }
    | undefined;
  if (!ports) {
    return {
      input:
        "The inputs of the nodes inside the group that are not connected inside it.",
      output:
        "The outputs of the nodes inside the group that are not connected inside it.",
    };
  }
  return {
    input: describeGroupPorts(ports.inputs),
    output: describeGroupPorts(ports.outputs),
  };
};

/** Explanation of a gate with the values that its control qubits must have. */
const gateExplanation = (data: Node["data"]): string | undefined => {
  const text = GATE_EXPLANATIONS[data.label];
  const values = controlValues(data);
  if (!values.includes("0")) return text;
  return text?.replace(
    /^(If .*? in state) \|1⟩/,
    values.includes("1")
      ? `If the control qubits are in the states ${values.map((value) => `|${value}⟩`).join(" and ")} (in this order)`
      : "$1 |0⟩",
  );
};

export const getNodeExplanation = (selectedNode: Node | null) => {
  if (!selectedNode) {
    return "";
  }

  if (selectedNode.type === "groupNode") {
    return getGroupExplanation(selectedNode);
  }

  if (selectedNode.type === GateNode) {
    return (
      gateExplanation(selectedNode.data) ??
      "Error: No explanation available for gate node: " +
        selectedNode.data.label
    );
  }

  if (selectedNode.type === DataTypeNode) {
    return (
      DATA_TYPE_EXPLANATIONS[selectedNode.data.label] ??
      "Error: No explanation available for data type node: " +
        selectedNode.data.label
    );
  }

  if (selectedNode.type === StatePreparationNode) {
    if (selectedNode.data.label === "Encode Value") {
      const encoding = explanationLabel(selectedNode);
      return encoding === "Encode Value"
        ? ENCODE_VALUE_EXPLANATION
        : `${ENCODE_VALUE_EXPLANATION}\n\n${encoding}: ${STATE_PREPERATION_EXPLANATIONS[encoding]}`;
    }
    return (
      STATE_PREPERATION_EXPLANATIONS[selectedNode.data.label] ??
      "Error: No explanation available for state preparation node: " +
        selectedNode.data.label
    );
  }

  if (isCustomExplanationNode(selectedNode)) {
    return (
      selectedNode.data.explanation ?? NODE_EXPLANATIONS[selectedNode.type] ?? ""
    );
  }

  return (
    NODE_EXPLANATIONS[selectedNode.type] ??
    "Error: No explanation available for node type: " + selectedNode.type
  );
};

const selector = (state: {
  selectedNode: Node | null;
  updateNodeLabel: (nodeId: string, nodeVal: string) => void;
  updateNodeValue: (
    nodeId: string,
    identifier: string,
    nodeVal: string,
  ) => void;
  setSelectedNode: (node: Node | null) => void;
  experienceLevel: unknown;
}) => ({
  selectedNode: state.selectedNode,
  updateNodeLabel: state.updateNodeLabel,
  updateNodeValue: state.updateNodeValue,
  setSelectedNode: state.setSelectedNode,
  experienceLevel: state.experienceLevel,
});

type PanelTab = "information" | "properties";

export const TextPanel = () => {
  const {
    selectedNode,
    updateNodeValue,
    setSelectedNode,
    experienceLevel,
  } = useStore(selector, shallow);

  const [activeTab, setActiveTab] = useState<PanelTab>("information");

  const propertyExplanations = getPropertyExplanations(
    selectedNode,
    experienceLevel,
  );

  const hasPropertyExplanations =
    Object.keys(propertyExplanations.required ?? {}).length > 0 ||
    Object.keys(propertyExplanations.optional ?? {}).length > 0;

  const inputOutputExplanations = getInputOutputExplanations(selectedNode);

  const editableImplementationType =
    getEditableNodeImplementationType(selectedNode);

  // Custom nodes (custom quantum/classical operators and domain blocks) have a
  // user-editable explanation. Their Information tab shows all explanations,
  // the Properties tab only the fields for configuring the implementation.
  const isCustomNode = isCustomExplanationNode(selectedNode);
  // blocks of a domain profile bring their own explanation
  const isExplorer = normalizeExperienceLevel(experienceLevel) === "explorer";
  // experts who work with beginners also see the simple explanation
  const mixedView = useMixedView();
  const simpleText =
    selectedNode?.type !== EditableNode &&
    (isExplorer || mixedView)
      ? simpleNodeText(selectedNode?.data)
      : undefined;
  const hasCustomProperties =
    selectedNode?.type === AlgorithmNode ||
    selectedNode?.type === ClassicalAlgorithmNode ||
    (selectedNode?.type === EditableNode && !!editableImplementationType);
  const showPropertiesTab = isCustomNode
    ? hasCustomProperties
    : hasPropertyExplanations;
  const showCustomProperties =
    hasCustomProperties && activeTab === "properties";

  const [idCopied, setIdCopied] = useState(false);

  const copyNodeId = async () => {
    if (!selectedNode) return;
    try {
      await navigator.clipboard.writeText(selectedNode.id);
      setIdCopied(true);
      setTimeout(() => setIdCopied(false), 1500);
    } catch {
      // Clipboard access can be denied; the id stays selectable.
    }
  };
  /**
   * When a different node is selected, always
   * start on the Information tab.
   *
   * This also prevents the user from being left
   * on the Properties tab when the newly selected
   * node has no properties.
   */
  useEffect(() => {
    setActiveTab("information");
  }, [selectedNode?.id]);

  /**
   * If the current node loses all visible property
   * explanations because of experience-level filtering,
   * automatically return to the Information tab.
   */
  useEffect(() => {
    if (!showPropertiesTab) {
      setActiveTab("information");
    }
  }, [showPropertiesTab]);

  const [_fileName, setFileName] = useState("");

  const [_uncomputeFileName, setUncomputeFileName] = useState("");

  const [implementationContent, setImplementationContent] = useState("");

  const validFields = [
    "gamma",
    "lambda",
    "theta",
    "phi",
    "parameterType",
    "quantumStateName",
    "implementationType",
    "uncomputeImplementationType",
    "implementation",
    "fileName",
    "uncomputeImplementation",
    "parameter",
    "nodeType",
    "indices",
    "clusteringAlgorithm",
    "numControls",
    "numTargets",
    "explanation",
    "implementationLanguage",
    "implementationFileName",
    "registerName",
    "value",
  ];

  const normalizeDegrees = (deg: number) => {
    const normalized = deg % 360;

    return normalized < 0 ? normalized + 360 : normalized;
  };

  const radToDeg = (rad: string | number) =>
    normalizeDegrees((parseFloat(String(rad)) * 180) / Math.PI);

  let validMinValue = 0;

  if (
    selectedNode?.type === "splitterNode" ||
    selectedNode?.type === "mergerNode"
  ) {
    validMinValue = 2;
  } else if (
    selectedNode?.type === "ifElseNode" ||
    selectedNode?.type === "controlStructureNode" ||
    selectedNode?.type === "mcmt-gate"
  ) {
    validMinValue = 1;
  }

  function handleNumberChange(field: string, value: string) {
    if (selectedNode) {
      if (field === "implementation") {
        setImplementationContent(value);
        updateImplementationLanguage(value);
      }

      if (validFields.includes(field)) {
        selectedNode.data[field] = value;

        updateNodeValue(selectedNode.id, field, value);
      } else if (!isNaN(Number(value))) {
        if (Number(value) < validMinValue) {
          selectedNode.data[field] = Number(validMinValue);

          updateNodeValue(selectedNode.id, field, String(validMinValue));
        } else {
          selectedNode.data[field] = Number(value);

          updateNodeValue(selectedNode.id, field, value);
        }
      }
    }
  }

  /**
   * Stores the language of code entered in the field. If the code does not tell,
   * a previously set language is kept; classical operators default to python.
   */
  function updateImplementationLanguage(code: string) {
    if (!selectedNode) return;
    const detected = detectImplementationLanguage(code);
    const language =
      detected ??
      selectedNode.data.implementationLanguage ??
      (selectedNode.type.toLowerCase().includes("classical") ? "python" : "qasm");
    if (code.trim() && language !== selectedNode.data.implementationLanguage) {
      selectedNode.data.implementationLanguage = language;
      updateNodeValue(selectedNode.id, "implementationLanguage", language);
    }
  }

  function handleFileUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    field: string,
  ) {
    if (event.target.files && selectedNode) {
      const file = event.target.files[0];

      const reader = new FileReader();

      reader.onload = function (e) {
        const fileContent = e.target?.result as string;

        if (field === "uncomputeImplementation") {
          selectedNode.data.uncomputeImplementation = fileContent;

          updateNodeValue(selectedNode.id, field, fileContent);

          updateNodeValue(selectedNode.id, "uncomputeFileName", file.name);

          setUncomputeFileName(file.name);
        } else {
          selectedNode.data.implementation = fileContent;

          updateNodeValue(selectedNode.id, "implementation", fileContent);

          updateNodeValue(selectedNode.id, "fileName", file.name);

          setFileName(file.name);

          if (selectedNode.type === EditableNode) {
            updateNodeValue(
              selectedNode.id,
              "implementationFileName",
              file.name,
            );
          }

          const extension = file.name.split(".").pop()?.toLowerCase();
          if (extension === "qasm" || extension === "py") {
            const language = extension === "py" ? "python" : "qasm";
            selectedNode.data.implementationLanguage = language;
            updateNodeValue(selectedNode.id, "implementationLanguage", language);
          } else {
            updateImplementationLanguage(fileContent);
          }
        }
      };

      reader.readAsText(file);
    }
  }

  /** Stores structured values (objects, lists) that handleNumberChange does not support. */
  function updateField(field: string, value: any) {
    if (!selectedNode) return;
    selectedNode.data[field] = value;
    updateNodeValue(selectedNode.id, field, value);
  }

  return (
    <>
      <aside className="flex flex-col w-full h-full overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
        <div className="p-2 font-semibold flex">
          <button
            onClick={() => {
              setSelectedNode(null);
            }}
          >
            <ArrowLeft />
          </button>

          <h2 className="flex-grow text-center">Properties Panel</h2>
        </div>

        <hr />

        {selectedNode && (
          <>
            {/* Tabs */}
            <div className="mt-4 border-b border-gray-200">
              <div
                className="flex"
                role="tablist"
                aria-label="Node information"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "information"}
                  onClick={() => setActiveTab("information")}
                  className={`flex-1 px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === "information"
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Information
                </button>

                {showPropertiesTab && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "properties"}
                    onClick={() => setActiveTab("properties")}
                    className={`flex-1 px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === "properties"
                        ? "border-blue-500 text-blue-600"
                        : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    Properties
                  </button>
                )}
              </div>
            </div>

            {/* Information Tab */}
            {activeTab === "information" && (
              <div role="tabpanel" className="p-2">
                <div>
                  <label
                    className="block text-sm font-medium text-start text-gray-700"
                    htmlFor="nodeId"
                  >
                    Node ID
                  </label>
                  <div className="mt-1 flex gap-2 items-center">
                    <input
                      id="nodeId"
                      type="text"
                      readOnly
                      value={selectedNode.id}
                      onFocus={(e) => e.target.select()}
                      className="border border-gray-300 rounded-md p-2 bg-gray-50 text-gray-700 font-mono text-xs w-full min-w-0"
                    />
                    <button
                      type="button"
                      onClick={copyNodeId}
                      className="text-xs text-blue-600 underline whitespace-nowrap"
                    >
                      {idCopied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                {simpleText && (
                  <div className="mt-3">
                    <h3 className="text-sm font-medium text-start text-gray-700">
                      In simple words
                    </h3>
                    <p className="mt-1 rounded-md border border-blue-400 bg-white p-2 text-left text-sm text-gray-700">
                      {simpleText}
                    </p>
                  </div>
                )}
                {simpleText && isExplorer && <PhaseGuide node={selectedNode} />}

                <div className="mt-3">
                  <label className="block text-sm font-medium text-start text-gray-700">
                    Explanation
                  </label>

                  {isCustomNode ? (
                    <>
                      <textarea
                        id="nodeExplanation"
                        name="nodeExplanation"
                        value={getNodeExplanation(selectedNode)}
                        onChange={(e) =>
                          handleNumberChange("explanation", e.target.value)
                        }
                        className="mt-1 border border-gray-300 rounded-md sm:text-sm p-2 bg-white text-gray-700 w-full min-h-28 resize-y focus:outline-none focus:ring-2 focus:ring-blue-400"
                        placeholder="Enter an explanation for this custom node..."
                      />
                      <div className="mt-1 flex justify-between gap-2 text-left text-xs text-gray-500">
                        <span>Describe what this node does for other users.</span>
                        {/* Domain blocks take their default text from the profile, so only operators can be reset */}
                        {selectedNode.type !== EditableNode &&
                          selectedNode.data.explanation != null &&
                          selectedNode.data.explanation !==
                            NODE_EXPLANATIONS[selectedNode.type] && (
                            <button
                              type="button"
                              className="text-blue-600 underline whitespace-nowrap"
                              onClick={() =>
                                handleNumberChange(
                                  "explanation",
                                  NODE_EXPLANATIONS[selectedNode.type] ?? "",
                                )
                              }
                            >
                              Reset to default
                            </button>
                          )}
                      </div>
                    </>
                  ) : (
                    <div className="mt-1 min-h-28 border border-gray-300 rounded-md sm:text-sm p-2 bg-gray-50 text-gray-700 whitespace-pre-line">
                      {getNodeExplanation(selectedNode)}
                    </div>
                  )}
                </div>

                <PropertyInputOutput
                  input={inputOutputExplanations.input}
                  output={inputOutputExplanations.output}
                />

                {isCustomNode && (
                  <PropertyExplanations properties={propertyExplanations} />
                )}
              </div>
            )}

            {/* Properties Tab (custom nodes render their fields below) */}
            {!isCustomNode && showPropertiesTab && activeTab === "properties" && (
              <div role="tabpanel" className="p-2">
                <PropertyExplanations properties={propertyExplanations} />
              </div>
            )}
          </>
        )}

        {selectedNode?.type === EditableNode &&
          editableImplementationType &&
          showCustomProperties && (
          <CustomOperatorImplementation
            selectedNode={selectedNode}
            updateField={updateField}
            implementationFields={
              <EditableNodeImplementationFields
                selectedNode={selectedNode}
                implementationType={editableImplementationType}
                handleNumberChange={handleNumberChange}
                handleFileUpload={handleFileUpload}
              />
            }
          />
        )}

        {selectedNode?.type === "positionNode" && (
          <div className="p-2 mt-3">
            <label
              className="block text-sm font-medium text-start text-gray-700"
              htmlFor="value"
            >
              Value
            </label>

            <div className="mt-1">
              <input
                type="text"
                id="value"
                name="value"
                value={selectedNode.data.value || ""}
                onChange={(e) => handleNumberChange("value", e.target.value)}
                className="border block w-full border-gray-300 rounded-md sm:text-sm p-2"
                placeholder="Enter a number"
              />
            </div>
          </div>
        )}

        {selectedNode?.type === OperatorNode && (
          <div className="p-2 mt-3">
            <ImplementationFields
              selectedNode={selectedNode}
              handleNumberChange={handleNumberChange}
              handleFileUpload={handleFileUpload}
              implementationContent={implementationContent}
              type=""
            />
          </div>
        )}

        {selectedNode?.type === "measurementNode" && (
          <div className="p-2 mt-3">
            {selectedNode.data.hasRegisterInput && (
              <>
                <label
                  className="block text-sm font-medium text-start text-gray-700"
                  htmlFor="registerName"
                >
                  Register Name
                </label>

                <div className="mt-1">
                  <input
                    type="text"
                    id="registerName"
                    name="registerName"
                    value={selectedNode.data.registerName || ""}
                    onChange={(e) =>
                      handleNumberChange("registerName", e.target.value)
                    }
                    className="border block w-full border-gray-300 rounded-md sm:text-sm p-2"
                    placeholder="Enter register name"
                  />
                </div>
              </>
            )}

            <ImplementationFields
              selectedNode={selectedNode}
              handleNumberChange={handleNumberChange}
              handleFileUpload={handleFileUpload}
              implementationContent={implementationContent}
              type=""
            />
          </div>
        )}

        {selectedNode?.type === "gateNode" && (
          <>
            {multi_parameterized_two_qubit.includes(
              selectedNode.data.label,
            ) && (
              <div className="p-2 mt-3">
                <label className="block text-sm font-medium text-start text-gray-700 mb-2">
                  Parameters
                </label>

                {[
                  {
                    key: "theta",
                    label: "θ",
                  },
                  {
                    key: "phi",
                    label: "φ",
                  },
                  {
                    key: "lambda",
                    label: "λ",
                  },
                  {
                    key: "gamma",
                    label: "γ",
                  },
                ].map(({ key, label }) => (
                  <div key={key} className="mb-3">
                    <label
                      className="block text-xs font-medium text-gray-600"
                      htmlFor={`param-${key}`}
                    >
                      {label}
                    </label>

                    <input
                      type="text"
                      id={`param-${key}`}
                      name={`param-${key}`}
                      value={
                        selectedNode.data.parameterType === "degree"
                          ? radToDeg(selectedNode.data[key] || 0)
                          : selectedNode.data[key] || ""
                      }
                      onChange={(e) => handleNumberChange(key, e.target.value)}
                      className="border block w-full border-gray-300 rounded-md sm:text-sm p-2"
                      placeholder={`Enter ${label}`}
                    />
                  </div>
                ))}

                <label
                  className="block text-sm font-medium text-start text-gray-700 mt-4"
                  htmlFor="parameterType"
                >
                  Parameter Type
                </label>

                <div className="mt-1">
                  <select
                    id="parameterType"
                    name="parameterType"
                    value={selectedNode.data.parameterType || ""}
                    onChange={(e) =>
                      handleNumberChange("parameterType", e.target.value)
                    }
                    className="border block w-full border-gray-300 rounded-md sm:text-sm p-2"
                  >
                    <option value="degree">Degree</option>

                    <option value="radian">Radian</option>
                  </select>
                </div>
              </div>
            )}
          </>
        )}

        {(selectedNode?.type === AlgorithmNode ||
          selectedNode?.type === ClassicalAlgorithmNode) &&
          showCustomProperties && (
          <CustomOperatorImplementation
            selectedNode={selectedNode}
            updateField={updateField}
            implementationFields={
              <ImplementationFields
                selectedNode={selectedNode}
                handleNumberChange={handleNumberChange}
                handleFileUpload={handleFileUpload}
                implementationContent={implementationContent}
                type=""
              />
            }
          />
        )}

        {selectedNode?.type === "splitterNode" && (
          <div className="p-2 mt-3">
            <ImplementationFields
              selectedNode={selectedNode}
              handleNumberChange={handleNumberChange}
              handleFileUpload={handleFileUpload}
              implementationContent={implementationContent}
              type=""
            />
          </div>
        )}

        {selectedNode?.type === "mergerNode" && (
          <div className="p-2 mt-3">
            <ImplementationFields
              selectedNode={selectedNode}
              handleNumberChange={handleNumberChange}
              handleFileUpload={handleFileUpload}
              implementationContent={implementationContent}
              type=""
            />
          </div>
        )}
      </aside>
    </>
  );
};

interface EditableNodeImplementationFieldsProps {
  selectedNode: Node;
  implementationType: "quantum" | "classical";
  handleNumberChange: (field: string, value: string) => void;
  handleFileUpload: (
    event: React.ChangeEvent<HTMLInputElement>,
    field: string,
  ) => void;
}

const EditableNodeImplementationFields: React.FC<
  EditableNodeImplementationFieldsProps
> = ({
  selectedNode,
  implementationType,
  handleNumberChange,
  handleFileUpload,
}) => {
  const isQuantum = implementationType === "quantum";

  const implementation = selectedNode.data.implementation || "";

  const fileName =
    selectedNode.data.implementationFileName ||
    selectedNode.data.fileName ||
    "";

  const language = selectedNode.data.implementationLanguage || "";

  return (
    <div className="p-2 mt-3 border border-gray-200 rounded-md bg-gray-50">
      <label className="block text-sm font-medium text-start text-gray-700">
        Custom Implementation
      </label>

      <p className="text-xs text-gray-500 mt-1 mb-3">
        {isQuantum
          ? "Custom Quantum Operator: upload a QASM or Python implementation."
          : "Custom Classical Operator: upload a Python implementation."}
      </p>

      <label
        className="block text-sm font-medium text-start text-gray-700"
        htmlFor="editableNodeImplementationFile"
      >
        Upload Implementation
      </label>

      <div className="mt-1">
        <input
          type="file"
          id="editableNodeImplementationFile"
          name="editableNodeImplementationFile"
          accept={
            isQuantum
              ? ".qasm,.py,text/x-python,application/x-python"
              : ".py,text/x-python,application/x-python"
          }
          onChange={(e) => handleFileUpload(e, "implementation")}
          className="border block w-full border-gray-300 rounded-md sm:text-sm p-2 bg-white"
        />
      </div>

      {fileName && (
        <div className="mt-1 text-xs text-gray-500">File: {fileName}</div>
      )}

      {language && (
        <div className="mt-1 text-xs text-gray-500">
          Language: {language === "qasm" ? "QASM" : "Python"}
        </div>
      )}

      <label
        className="block text-sm font-medium text-start text-gray-700 mt-3"
        htmlFor="editableNodeImplementation"
      >
        Implementation
      </label>

      <textarea
        id="editableNodeImplementation"
        name="editableNodeImplementation"
        value={implementation}
        onChange={(e) => handleNumberChange("implementation", e.target.value)}
        className="border block w-full border-gray-300 rounded-md sm:text-sm p-2 h-48 overflow-auto bg-white font-mono text-xs"
        placeholder={
          isQuantum
            ? "Upload a .qasm or .py file, or enter the implementation manually..."
            : "Upload a .py file, or enter the Python implementation manually..."
        }
      />
    </div>
  );
};

interface ImplementationFieldsProps {
  selectedNode: any;
  handleNumberChange: (field: string, value: string) => void;
  handleFileUpload: (
    event: React.ChangeEvent<HTMLInputElement>,
    field: string,
  ) => void;
  implementationContent: string;
  type?: "" | "uncompute";
}

export const ImplementationFields: React.FC<ImplementationFieldsProps> = ({
  selectedNode,
  handleNumberChange,
  handleFileUpload,
  implementationContent,
  type = "",
}) => {
  const isUncompute = type === "uncompute";

  const prefix = isUncompute ? "uncompute" : "";
  const isClassical = selectedNode.type.includes("classical");

  const implementationKey = `${prefix}${
    isUncompute ? "Implementation" : "implementation"
  }`;

  const fileNameKey = `${prefix}${isUncompute ? "FileName" : "fileName"}`;

  return (
    <>
      <label
        className="block text-sm font-medium text-start text-gray-700 mt-2"
        htmlFor={`${prefix}FileUpload`}
      >
        {isUncompute
          ? "Upload Uncompute Implementation File"
          : isClassical
            ? "Upload Python File"
            : "Upload QASM File or Python File"}
      </label>

      <div className="mt-1">
        <input
          type="file"
          accept={isClassical ? ".py" : ".qasm,.py"}
          id={`${prefix}FileUpload`}
          name={`${prefix}FileUpload`}
          onChange={(e) => handleFileUpload(e, implementationKey)}
          className="border block w-full border-gray-300 rounded-md sm:text-sm p-2"
        />
      </div>

      <span className="text-sm text-gray-500">
        {selectedNode.data[fileNameKey]}
      </span>

      <label
        className="block text-sm font-medium text-start text-gray-700 mt-2"
        htmlFor={`${implementationKey}Content`}
      >
        {isUncompute
          ? "Uncompute Implementation Content"
          : "Implementation Content"}
      </label>

      <textarea
        id={`${implementationKey}Content`}
        name={`${implementationKey}Content`}
        value={selectedNode.data[implementationKey] || implementationContent}
        onChange={(e) => handleNumberChange(implementationKey, e.target.value)}
        className="border block w-full border-gray-300 rounded-md sm:text-sm p-2 h-32 overflow-auto"
        placeholder="File content will appear here or enter manually"
      />
    </>
  );
};
