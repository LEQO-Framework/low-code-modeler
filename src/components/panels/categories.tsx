import { Edge } from "reactflow";
import * as consts from "../../constants";

export type NodeType = (typeof consts.NodeTypes)[number];

export interface Node {
  label: string;
  /** Human-readable name shown in the palette; `label` stays the internal key. */
  displayName?: string;
  type: NodeType;
  dataType?: string;
  icon?: string | string[];
  description: string;
  completionGuaranteed?: boolean;
  aliases?: string[];
  compactOptions: boolean[];
  properties?: any[];
  constraints?: any[];
  mapping?: string[][];
  category?: string;
  outputType?: string;
  isDataType?: boolean;
  inputPorts?: any[];
  outputPorts?: any[];
  operatorKind?: "quantum" | "classical";
  data?: Record<string, any>;
}

export interface Template {
  id: string;
  timestamp?: string;
  icon: string;
  label: string;
  type: string;
  name: string;
  description: string;
  completionGuaranteed: boolean;
  compactOptions: boolean[];
  flowData: {
    metadata?: any | any[];
    nodes: Node[];
    edges: Edge[];
    viewport?: { x: number; y: number; zoom: number };
  };
}

export interface CategoryEntry {
  description?: string | string[];
  content: CategoryContent;
}

export type CategoryContent =
  | Node[]
  | {
      [subcategory: string]: Node[] | { [subsubcategory: string]: Node[] };
    };

/**
 * Block that adds a controlled gate which acts when its control qubits are |0⟩. On the
 * canvas it is the normal gate with a control value of 0.
 */
const controlledOnZero = (
  gate: string,
  displayName: string,
  description: string,
  controlValue = "0",
): Node => {
  const name = gate.replace("(θ)", "");
  return {
    label: `${gate} (Control 0)`,
    displayName,
    aliases: [
      "Controlled-0",
      "Control 0",
      "Open Control",
      "Negative Control",
      gate,
    ],
    type: consts.GateNode,
    icon: [`${name}_0_palette.png`, `PaletteIcon_${name}_0_Beginner.png`],
    description,
    completionGuaranteed: true,
    compactOptions: [true, false],
    data: { label: gate, controlValue },
  };
};

export const categories: Record<string, CategoryEntry> = {
  [consts.boundaryNodes]: {
    description:
      "Blocks that convert between classical and quantum information.",
    content: {
      "Classical To Quantum": [
        {
          label: "Encode Value",
          type: consts.StatePreparationNode,
          icon: [
            "PaletteIcon_EncodeValue.png",
            "PaletteIcon_Ancilla_EncodeValue.png",
          ],
          description: "Encodes a classical value into a quantum state.",
          completionGuaranteed: true,
          compactOptions: [true],
        },
        {
          label: "Basis Encoding",
          type: consts.StatePreparationNode,
          icon: [
            "PaletteIcon_BasisEncoding.png",
            "PaletteIcon_Ancilla_BasisEncoding.png",
          ],
          description:
            "Encodes classical bits into computational basis quantum states.",
          completionGuaranteed: true,
          compactOptions: [false],
        },
        {
          label: "Custom Encoding",
          type: consts.StatePreparationNode,
          icon: [
            "PaletteIcon_CustomEncoding.png",
            "PaletteIcon_Ancilla_CustomEncoding.png",
          ],
          description:
            "Encodes classical bits into quantum states using a custom encoding.",
          completionGuaranteed: true,
          compactOptions: [false],
        },
        {
          label: "Angle Encoding",
          type: consts.StatePreparationNode,
          icon: [
            "PaletteIcon_AngleEncoding.png",
            "PaletteIcon_Ancilla_AngleEncoding.png",
          ],
          description: "Encodes classical data into qubit rotation angles.",
          completionGuaranteed: true,
          compactOptions: [false],
        },
        {
          label: "Amplitude Encoding",
          type: consts.StatePreparationNode,
          icon: [
            "PaletteIcon_AmplitudeEncoding.png",
            "PaletteIcon_Ancilla_AmplitudeEncoding.png",
          ],
          description:
            "Encodes a normalized classical vector into quantum state amplitudes.",
          completionGuaranteed: true,
          compactOptions: [false],
        },
        {
          label: "Matrix Encoding",
          type: consts.StatePreparationNode,
          icon: [
            "PaletteIcon_MatrixEncoding.png",
            "PaletteIcon_Ancilla_MatrixEncoding.png",
          ],
          description: "Represents a matrix as a quantum operation.",
          completionGuaranteed: true,
          compactOptions: [false],
        },
        {
          label: "Schmidt Decomposition",
          type: consts.StatePreparationNode,
          icon: [
            "PaletteIcon_SchmidtDecomposition.png",
            "PaletteIcon_Ancilla_SchmidtDecomposition.png",
          ],
          description:
            "Encodes a normalized classical vector into quantum state amplitudes.",
          completionGuaranteed: true,
          compactOptions: [false],
        },
        {
          label: "Prepare State",
          type: consts.StatePreparationNode,
          icon: ["PaletteIcon_PrepareState.png", "PrepareState.png"],
          description: "Initializes qubits into a specific quantum state.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],
      "Quantum To Classical": [
        {
          label: "Measurement",
          type: consts.MeasurementNode,
          icon: "PaletteIcon_Measurement.png",
          description:
            "Measures a quantum state and returns its classical information and collapsed quantum state.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],
    },
  },

  [consts.circuitLevelNodes]: {
    description: "Basic blocks for quantum circuits.",
    content: {
      Qubit: [
        {
          label: "Qubit Circuit",
          type: consts.GateNode,
          icon: ["qubit.png", "PaletteIcon_Qubit_Beginner.png"],
          description: "Represents a single qubit used in the circuit.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],

      "Pauli Gates": [
        {
          label: "I",
          displayName: "Identity (I)",
          aliases: ["Identity", "Pauli-I", "ID"],
          type: consts.GateNode,
          icon: ["identity.svg", "PaletteIcon_I_Beginner.png"],
          description: "Identity gate: leaves the state unchanged.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "X",
          displayName: "Pauli-X",
          aliases: ["Pauli-X", "NOT"],
          type: consts.GateNode,
          icon: ["pauliX.png", "PaletteIcon_X_Beginner.png"],
          description: "Pauli-X gate: flips the state.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "Y",
          displayName: "Pauli-Y",
          aliases: ["Pauli-Y"],
          type: consts.GateNode,
          icon: ["pauliY.png", "PaletteIcon_Y_Beginner.png"],
          description: "Pauli-Y gate: flips and phases the qubit state.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "Z",
          displayName: "Pauli-Z",
          aliases: ["Pauli-Z"],
          type: consts.GateNode,
          icon: ["pauliZ.png", "PaletteIcon_Z_Beginner.png"],
          description: "Pauli-Z gate: adds phase to |1⟩ state.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],

      "Basis Change": [
        {
          label: "H",
          displayName: "Hadamard (H)",
          aliases: ["Hadamard"],
          type: consts.GateNode,
          icon: ["hadamard.png", "PaletteIcon_Hadamard_Beginner.png"],
          description: "Creates superposition.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],

      "Phase Gates": [
        {
          label: "S",
          displayName: "S (π/2 Phase)",
          aliases: ["π/2 Phase"],
          type: consts.GateNode,
          icon: ["S_palette.png", "PaletteIcon_S_Beginner.png"],
          description: "S gate phase shift.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "SDG",
          displayName: "S† (S-Dagger)",
          aliases: ["S†"],
          type: consts.GateNode,
          icon: ["SDG_palette.png", "PaletteIcon_SDG_Beginner.png"],
          description: "Inverse S gate.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "T",
          displayName: "T (π/4 Phase)",
          aliases: ["π/4 Phase"],
          type: consts.GateNode,
          icon: ["t.png", "PaletteIcon_T_Beginner.png"],
          description: "T gate phase shift.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "TDG",
          displayName: "T† (T-Dagger)",
          aliases: ["T†"],
          type: consts.GateNode,
          icon: ["TDG_palette.png", "PaletteIcon_TDG_Beginner.png"],
          description: "Inverse T gate.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],

      "Rotation Gates": [
        {
          label: "RX(θ)",
          displayName: "X-Rotation RX(θ)",
          type: consts.GateNode,
          icon: ["RX_palette.png", "PaletteIcon_RotateX_Beginner.png"],
          description: "X-axis rotation.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "RY(θ)",
          displayName: "Y-Rotation RY(θ)",
          type: consts.GateNode,
          icon: ["RY_palette.png", "PaletteIcon_RotateY_Beginner.png"],
          description: "Y-axis rotation.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "RZ(θ)",
          displayName: "Z-Rotation RZ(θ)",
          type: consts.GateNode,
          icon: ["RZ_palette.png", "PaletteIcon_RotateZ_Beginner.png"],
          description: "Z-axis rotation.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "P(λ)",
          displayName: "Phase P(λ)",
          aliases: ["Phase"],
          icon: ["PaletteIcon_Phase.png", "PaletteIcon_Phase_Beginner.png"],
          type: consts.GateNode,
          description: "Phase shift of the |1⟩ state by λ.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],

      "Universal Gates": [
        {
          label: "U1(λ)",
          aliases: ["U1"],
          icon: ["PaletteIcon_U1.png", "PaletteIcon_U1_Beginner.png"],
          type: consts.GateNode,
          description: "Universal gate with one angle (phase λ).",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "U2(φ,λ)",
          aliases: ["U2"],
          type: consts.GateNode,
          icon: ["PaletteIcon_U2.png", "PaletteIcon_U2_Beginner.png"],
          description: "Universal gate with two angles φ and λ.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "U3(θ,φ,λ)",
          aliases: ["U3"],
          icon: ["PaletteIcon_U3.png", "PaletteIcon_U3_Beginner.png"],
          type: consts.GateNode,
          description: "General single-qubit rotation with angles θ, φ and λ.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],

      "Two-Qubit Gates": [
        {
          label: "CNOT",
          displayName: "CNOT (Controlled-X)",
          aliases: ["Controlled-X"],
          type: consts.GateNode,
          icon: ["CNOT_palette.png", "PaletteIcon_CNOT_Beginner.png"],
          description: "Controlled NOT.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "CY",
          displayName: "Controlled-Y (CY)",
          aliases: ["Controlled-Y"],
          type: consts.GateNode,
          icon: ["CY_palette.png", "PaletteIcon_CY_Beginner.png"],
          description: "Controlled Y gate.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "CZ",
          displayName: "Controlled-Z (CZ)",
          aliases: ["Controlled-Z"],
          type: consts.GateNode,
          icon: ["CZ_palette.png", "PaletteIcon_CZ_Beginner.png"],
          description: "Controlled Z gate.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "SWAP",
          type: consts.GateNode,
          icon: ["SWAP_palette.png", "PaletteIcon_SWAP_Beginner.png"],
          description: "Swaps qubits.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "CH",
          displayName: "Controlled-H (CH)",
          aliases: ["Controlled-H"],
          type: consts.GateNode,
          icon: ["CH_palette.png", "PaletteIcon_CH_Beginner.png"],
          description: "Controlled Hadamard.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "CRX(θ)",
          displayName: "Controlled-RX(θ)",
          aliases: ["Controlled-RX(θ)"],
          type: consts.GateNode,
          icon: ["CRX_palette.png", "PaletteIcon_CRX_Beginner.png"],
          description: "Controlled rotation by θ around X-axis.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "CRY(θ)",
          displayName: "Controlled-RY(θ)",
          aliases: ["Controlled-RY(θ)"],
          type: consts.GateNode,
          icon: ["CRY_palette.png", "PaletteIcon_CRY_Beginner.png"],
          description: "Controlled rotation by θ around Y-axis.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "CRZ(θ)",
          displayName: "Controlled-RZ(θ)",
          aliases: ["Controlled-RZ(θ)"],
          type: consts.GateNode,
          icon: ["CRZ_palette.png", "PaletteIcon_CRZ_Beginner.png"],
          description: "Controlled rotation by θ around Z-axis.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "CU",
          displayName: "Controlled-U (CU)",
          aliases: ["Controlled-U", "Controlled-0"],
          type: consts.GateNode,
          icon: ["CU_palette.png", "PaletteIcon_CU_Beginner.png"],
          description:
            "Controlled U: applies U if the control has the selected value (0 or 1).",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],
      "Controlled-0 Gates": [
        controlledOnZero(
          "CNOT",
          "Controlled-0 X (CNOT)",
          "Flips the target if the control is |0⟩.",
        ),
        controlledOnZero(
          "CY",
          "Controlled-0 Y (CY)",
          "Applies Y to the target if the control is |0⟩.",
        ),
        controlledOnZero(
          "CZ",
          "Controlled-0 Z (CZ)",
          "Applies Z to the target if the control is |0⟩.",
        ),
        controlledOnZero(
          "CH",
          "Controlled-0 H (CH)",
          "Applies a Hadamard gate to the target if the control is |0⟩.",
        ),
        controlledOnZero(
          "CRX(θ)",
          "Controlled-0 RX(θ)",
          "Rotates the target by θ around the X-axis if the control is |0⟩.",
        ),
        controlledOnZero(
          "CRY(θ)",
          "Controlled-0 RY(θ)",
          "Rotates the target by θ around the Y-axis if the control is |0⟩.",
        ),
        controlledOnZero(
          "CRZ(θ)",
          "Controlled-0 RZ(θ)",
          "Rotates the target by θ around the Z-axis if the control is |0⟩.",
        ),
        controlledOnZero(
          "Toffoli",
          "Controlled-0 Toffoli (CCNOT)",
          "Flips the target if both controls are |0⟩.",
          "00",
        ),
        controlledOnZero(
          "CSWAP",
          "Controlled-0 Fredkin (CSWAP)",
          "Swaps two qubits if the control is |0⟩.",
        ),
      ],
      "Multi-Control Blocks": [
        {
          label: "Toffoli",
          displayName: "Toffoli (CCNOT)",
          aliases: ["CCNOT", "Controlled-Controlled-NOT"],
          type: consts.GateNode,
          icon: ["Toffoli_palette.png", "PaletteIcon_Toffoli_Beginner.png"],
          description: "CCNOT: flips target if both controls are |1⟩.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "CSWAP",
          displayName: "Fredkin (CSWAP)",
          aliases: ["Fredkin"],
          type: consts.GateNode,
          icon: ["CSWAP_palette.png", "PaletteIcon_CSWAP_Beginner.png"],
          description: "Controlled SWAP: swaps two qubits if control is |1⟩.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "MCMT Gate",
          type: consts.MCMTGateNode,
          icon: "PaletteIcon_MCMT.png",
          description:
            "Multi-Controlled Multi-Target Gate. Applies a base gate to multiple targets using multiple controls.",
          completionGuaranteed: true,
          compactOptions: [false, true],
          data: {
            label: "MCMT Gate",
            baseGate: "x",
            numControls: 1,
            numTargets: 1,
            parameter: 0,
          },
        },
      ],
      "Algorithmic Blocks": [
        {
          label: "QFT",
          aliases: ["Quantum Fourier Transform"],
          type: consts.QFTNode,
          icon: ["QFT_palette.png"],
          description: "Quantum Fourier Transform.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "Inverse QFT",
          aliases: ["IQFT"],
          type: consts.InverseQFTNode,
          icon: ["InverseQFT_palette.png"],
          description: "Inverse QFT.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],

      Utilities: [
        {
          label: "Splitter",
          type: consts.SplitterNode,
          icon: "Splitter_palette.png",
          description: "Splits register.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "Merger",
          type: consts.MergerNode,
          icon: "Merger_palette.png",
          description: "Merges qubits.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],
    },
  },

  [consts.dataTypes]: {
    description: [
      "Classical and quantum data types such as bits, angles, qubits, and arrays used to define block inputs.",
      "Classical data types such as bits and arrays used to define block inputs.",
    ],
    content: {
      "Classical Datatypes": [
        //{ label: "angle", dataType: "angle", type: consts.DataTypeNode, icon: "PaletteIcon_Angle.png", description: "Represents a rotation angle.", completionGuaranteed: false, compactOptions: [true, false] },
        {
          label: "bit",
          dataType: "bit",
          type: consts.DataTypeNode,
          icon: "PaletteIcon_Bit.png",
          description: "A binary value (0 or 1).",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "boolean",
          dataType: "boolean",
          type: consts.DataTypeNode,
          icon: "PaletteIcon_Boolean.png",
          description: "True/false value used for logic.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        //{ label: "complex", dataType: "complex", type: consts.DataTypeNode, icon: "PaletteIcon_Complex.png", description: "A number with real and imaginary parts.", completionGuaranteed: false, compactOptions: [true, false] },
        //{ label: "duration", dataType: "duration", type: consts.DataTypeNode, icon: "PaletteIcon_Duration.png", description: "Represents a time duration.", completionGuaranteed: false, compactOptions: [true, false] },
        //{ label: "int", dataType: "int", type: consts.DataTypeNode, icon: "PaletteIcon_Int.png", description: "Integer value (whole number).", completionGuaranteed: true, compactOptions: [true, false] },
        {
          label: "Number",
          dataType: "float",
          type: consts.DataTypeNode,
          icon: "PaletteIcon_Number.png",
          description:
            "Integer value (whole number) or floating-point number (decimal).",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "Array",
          dataType: "Array",
          type: consts.DataTypeNode,
          icon: "PaletteIcon_Array.png",
          description: "A list of values, possibly of varying length.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "File",
          dataType: "file",
          type: consts.DataTypeNode,
          icon: "PaletteIcon_File.png",
          description: "URL or file path to data.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "String",
          dataType: "string",
          type: consts.DataTypeNode,
          icon: "PaletteIcon_String.png",
          description: "Text value, possibly of varying length.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],
      "Quantum Datatypes": [
        {
          label: "Ancilla",
          dataType: consts.AncillaNode,
          type: consts.AncillaNode,
          icon: "PaletteIcon_Ancilla.png",
          description: "Helper qubit used temporarily in a computation.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: "Qubit Array",
          dataType: consts.QubitNode,
          type: consts.QubitNode,
          icon: [
            "PaletteIcon_QuantumRegister.png",
            "PaletteIcon_QubitArray.png",
          ],
          description: "Basic unit of quantum information.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
      ],
    },
  },

  [consts.operator]: {
    description: [
      "Predefined quantum and classical operators, including oracles, arithmetic, bitwise, and comparison operations.",
      "Predefined quantum operators.",
    ],
    content: {
      "Quantum Operators": {
        "Oracles & Algorithms": [
          {
            label: "Deutsch-Jozsa",
            type: consts.DeutschJozsaNode,
            icon: "PaletteIcon_DeutschJozsa.png",
            description:
              "Evaluates if a hidden boolean function is constant or balanced.",
            completionGuaranteed: true,
            compactOptions: [false, true],
          },
          {
            label: "Grover Oracle",
            type: consts.UniversalOracleNode,
            icon: "PaletteIcon_Oracle.png",
            description:
              "Arbitrary Oracle defined by a Truth Table for Boolean or Phase evaluation.",
            completionGuaranteed: true,
            compactOptions: [false, true],
          },
          {
            label: "Grover Diffuser",
            type: consts.GroverDiffuserNode,
            icon: "PaletteIcon_GroverDiffuser.png",
            description:
              "Applies inversion about the mean for amplitude amplification.",
            completionGuaranteed: true,
            compactOptions: [false, true],
          },
          {
            label: "Grover's Search Algorithm",
            type: consts.GroverNode,
            icon: "PaletteIcon_GroverAlg.png",
            description:
              "Complete Grover search with integrated Oracle and Diffuser.",
            completionGuaranteed: true,
            compactOptions: [false, true],
          },
          {
            label: "QAOA Ansatz",
            type: consts.QAOANode,
            icon: "PaletteIcon_QAOA.png",
            description:
              "Generates a parameterized Quantum Approximate Optimization Algorithm (QAOA) circuit for a given graph.",
            completionGuaranteed: true,
            compactOptions: [false, true],
            data: {
              label: "QAOA Ansatz",
              p: 1,
              problem: "MaxCut",
              optimizer: "COBYLA",
              outputIdentifier: "",
            },
          },
          {
            label: "VQE Ansatz",
            type: consts.VQENode,
            icon: "PaletteIcon_VQE.png",
            description:
              "Generates a parameterized circuit for the Variational Quantum Eigensolver (VQE) to find the lowest energy of a Hamiltonian or solve a graph problem.",
            completionGuaranteed: true,
            compactOptions: [false, true],
          },
          {
            label: "QUBO Solver",
            type: consts.QUBONode,
            icon: "PaletteIcon_QUBO.png",
            description:
              "Solves a quadratic unconstrained binary optimization (QUBO) problem. LEQO selects the algorithm (QAOA or VQE) and its number of layers.",
            completionGuaranteed: true,
            compactOptions: [false, true],
          },
        ],
        "Arithmetic & Logic": [
          {
            label: consts.quantumLabel + consts.arithmeticOperatorLabel,
            type: consts.OperatorNode,
            icon: [
              "PaletteIcon_ArithmeticOperator.png",
              "PaletteIcon_Ancilla_ArithmeticOperator.png",
            ],
            description: "Performs quantum arithmetic (add, subtract, etc.).",
            completionGuaranteed: true,
            compactOptions: [true, false],
          },
          {
            label: consts.quantumLabel + consts.bitwiseOperatorLabel,
            type: consts.OperatorNode,
            icon: [
              "PaletteIcon_BitwiseOperator.png",
              "PaletteIcon_Ancilla_BitwiseOperator.png",
            ],
            description: "Applies quantum bitwise operations.",
            completionGuaranteed: true,
            compactOptions: [true, false],
          },
          {
            label: consts.quantumLabel + consts.comparisonOperatorLabel,
            type: consts.OperatorNode,
            icon: [
              "PaletteIcon_ComparisonOperator.png",
              "PaletteIcon_Ancilla_ComparisonOperator.png",
            ],
            description: "Performs quantum comparisons (e.g., equality).",
            completionGuaranteed: false,
            compactOptions: [true, false],
          },
          {
            label: consts.quantumLabel + consts.minMaxOperatorLabel,
            type: consts.OperatorNode,
            icon: [
              "PaletteIcon_MinMaxOperator.png",
              "PaletteIcon_Ancilla_MinMaxOperator.png",
            ],
            description: "Finds min or max between quantum values.",
            completionGuaranteed: false,
            compactOptions: [true, false],
          },
          // { label: "Grover", type: consts.OperatorNode, icon: ["PaletteIcon_Grover.png", "PaletteIcon_Ancilla_Grover.png"],description: "Applies Grover’s algorithm to amplify the probability of marked states in an unstructured search space.", completionGuaranteed: false, compactOptions: [true, false]}
          // { label: "QFT", type: consts.OperatorNode, icon: ["PaletteIcon_QFT.png", "PaletteIcon_Ancilla_QFT.png"], description: "Applies the Quantum Fourier Transform to map quantum states into the frequency domain." completionGuaranteed: false, compactOptions: [true, false]},
          // { label: "QPE", type: consts.OperatorNode, icon: ["PaletteIcon_QPE.png", "PaletteIcon_Ancilla_QPE.png"], description: "Estimates the phase (eigenvalue) of a unitary operator given an eigenstate.", completionGuaranteed: false, compactOptions: [true, false] }
          // { label: "VQE", type: consts.OperatorNode, icon: ["PaletteIcon_VQE.png", "PaletteIcon_Ancilla_VQE.png"], description: "Hybrid quantum-classical algorithm that minimizes an energy expectation value using a parameterized quantum circuit.", completionGuaranteed: false, compactOptions: [true, false] }
        ],
      },
      "Classical Operators": [
        {
          label: consts.classicalLabel + consts.arithmeticOperatorLabel,
          type: consts.ClassicalOperatorNode,
          icon: "PaletteIcon_Classical_ArithmeticOperator.png",
          description: "Performs classical arithmetic operations.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: consts.classicalLabel + consts.bitwiseOperatorLabel,
          type: consts.ClassicalOperatorNode,
          icon: "PaletteIcon_Classical_BitwiseOperator.png",
          description: "Applies classical bitwise logic (AND, OR, etc.).",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: consts.classicalLabel + consts.comparisonOperatorLabel,
          type: consts.ClassicalOperatorNode,
          icon: "PaletteIcon_Classical_ComparisonOperator.png",
          description: "Compares classical values.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: consts.classicalLabel + consts.minMaxOperatorLabel,
          type: consts.ClassicalOperatorNode,
          icon: "PaletteIcon_Classical_MinMaxOperator.png",
          description: "Finds min or max between classical values.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
      ],
    },
  },

  [consts.controlStructureNodes]: {
    description:
      "Control structures like conditionals and loops that influence the execution flow.",
    content: [
      {
        label: "If-Then-Else",
        type: consts.IfElseNode,
        icon: "PaletteIcon_IfElse.png",
        description:
          "Conditional block that branches based on a boolean input.",
        completionGuaranteed: true,
        compactOptions: [true, false],
      },
      {
        label: "Repeat",
        type: consts.ControlStructureNode,
        icon: "PaletteIcon_Repeat.png",
        description: "Repeats a block of operations a fixed number of times.",
        completionGuaranteed: true,
        compactOptions: [true, false],
      },
    ],
  },

  [consts.customOperators]: {
    description:
      "User-defined custom operation with arbitrarily classical and quantum inputs/outputs.",
    content: [
      {
        label: "Custom Quantum Operator",
        type: consts.AlgorithmNode,
        icon: [
          "PaletteIcon_CustomQuantumOperator.png",
          "PaletteIcon_Ancilla_CustomQuantumOperator.png",
        ],
        description:
          "Encapsulates a reusable quantum operation defined by the user.",
        completionGuaranteed: true,
        compactOptions: [true, false],
      },
      {
        label: "Custom Classical Operator",
        type: consts.ClassicalAlgorithmNode,
        icon: "PaletteIcon_CustomClassicalOperator.png",
        description:
          "Encapsulates a reusable classical computation defined by the user.",
        completionGuaranteed: true,
        compactOptions: [true, false],
      },
    ],
  },

  [consts.machineLearningNodes]: {
    description:
      "Elements for implementing classical and quantum machine learning algorithms focused on clustering, classification, and dimensionality reduction.",
    content: {
      "Quantum ML Elements": [
        {
          label: "Quantum Clustering",
          type: consts.PluginNode,
          icon: "PaletteIcon_QuantumClustering.png",
          description:
            "Performs clustering using a quantum-enhanced clustering algorithm.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "Quantum Neural Network",
          type: consts.PluginNode,
          icon: "PaletteIcon_qnn.png",
          description:
            "Classifies data using a quantum neural network model (QNN).",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: "Quantum K-Nearest Neighbours",
          type: consts.PluginNode,
          icon: "PaletteIcon_quantum-k-nearest-neighbours.png",
          description:
            "Performs classification using a quantum k-nearest neighbours (QkNN) algorithm.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: "Quantum Parzen Windows",
          type: consts.PluginNode,
          icon: "PaletteIcon_quantum-parzen-window.png",
          description:
            "Performs classification using a quantum-enhanced Parzen window approach.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: "Quantum Kernel Estimator",
          type: consts.PluginNode,
          icon: "PaletteIcon_quantum-kernel-estimation.png",
          description:
            "Generates a kernel matrix using a quantum kernel for use in downstream algorithms such as support vector machines.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: "Variational Quantum Classifier",
          type: consts.PluginNode,
          icon: "PaletteIcon_vqc.png",
          description:
            "Implements a variational quantum classifier (VQC) using parameterized quantum circuits for supervised learning tasks.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: "Hybrid Autoencoder",
          type: consts.PluginNode,
          icon: "PaletteIcon_hybrid-autoencoder.png",
          description:
            "Reduces data dimensionality using a combination of classical and quantum components.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
      ],

      "Classical ML Elements": [
        {
          label: "Classical Clustering",
          type: consts.PluginNode,
          icon: "PaletteIcon_ClassicalClustering.png",
          description: "Clusters data using standard algorithms.",
          completionGuaranteed: true,
          compactOptions: [true, false],
        },
        {
          label: "Support Vector Machine",
          type: consts.PluginNode,
          icon: "PaletteIcon_svm.png",
          description: "Classifies data with a support vector machine.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
        {
          label: "Neural Network",
          type: consts.PluginNode,
          icon: "PaletteIcon_neural-network.png",
          description:
            "A classical neural network for general-purpose learning tasks such as classification and regression.",
          completionGuaranteed: false,
          compactOptions: [true, false],
        },
      ],
    },
  },

  [consts.templates]: {
    description: "Configurable quantum algorithms directly to use.",
    content: [
      {
        label: consts.grover,
        type: consts.templates,
        icon: "Grover.png",
        description:
          "Searches for the correct answer in a large set of possibilities faster than a normal search.",
        completionGuaranteed: false,
        compactOptions: [true, false],
      },
      {
        label: consts.hadamard_test_real_part,
        type: consts.templates,
        icon: "HadamardTestRealPart.png",
        description:
          "Measures the real (non-imaginary) part of a result produced by a quantum operation.",
        completionGuaranteed: true,
        compactOptions: [true, false],
      },
      {
        label: consts.hadamard_test_imaginary_part,
        type: consts.templates,
        icon: "HadamardTestImaginaryPart.png",
        description:
          "Measures the imaginary part of a result produced by a quantum operation.",
        completionGuaranteed: true,
        compactOptions: [true, false],
      },
      {
        label: consts.swap_test,
        type: consts.templates,
        icon: "SWAPTest.png",
        description:
          "Compares two quantum states and tells how similar they are.",
        completionGuaranteed: true,
        compactOptions: [true, false],
      },
      {
        label: consts.qaoa,
        type: consts.templates,
        icon: "QAOA.png",
        description:
          "Solves optimization problems by combining a quantum process with a classical optimizer.",
        completionGuaranteed: false,
        compactOptions: [true, false],
      },
      {
        label: consts.quantum_k_means,
        type: consts.templates,
        icon: "quantumClusteringIcon.png",
        description:
          "Clusters data points into k groups using a quantum-enhanced K-Means algorithm.",
        completionGuaranteed: true,
        compactOptions: [true, false],
      },
    ],
  },
};
