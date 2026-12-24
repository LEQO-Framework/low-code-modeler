import { tutorial } from "@/config/site";
import { templates } from "@/constants";
import { DEFAULT_TEMPLATE_ICON } from "@/lib/templatePreview";

/** Example data for dialogs that otherwise only open for a real job. Nothing is sent to a backend. */

/**
 * What the palette shows during a tour instead of the user's own state: one open category,
 * with a marked block or, for Templates, an example while the user has no templates.
 */
export interface PaletteView {
  category: string;
  /** Opens only this subcategory; without it all are open. */
  subcategory?: string;
  block?: string;
}

/** Template shown in the library and the palette while the user has none. */
export const EXAMPLE_TEMPLATE = {
  id: "example",
  name: "Encode a Number",
  author: "",
  label: "example",
  type: templates,
  completionGuaranteed: true,
  compactOptions: [true, false],
  description: "Encodes a number into a quantum state with basis encoding.",
  icon: DEFAULT_TEMPLATE_ICON, // shows a schematic of the model
  flowData: { nodes: tutorial.nodes, edges: tutorial.initialEdges },
};

/** Profile shown in the Profile Manager. */
export const EXAMPLE_PROFILE = {
  name: "Logistics",
  domainBlocks: {
    dataTypes: {
      description: "",
      content: [
        {
          label: "Vehicle",
          description: "A vehicle that delivers goods.",
          outputPorts: [
            { name: "vehicle", type: "Vehicle", kind: "classical", optional: false },
          ],
          properties: [
            { name: "type", type: "VehicleType", required: true },
            { name: "capacity", type: "int", required: true },
          ],
          constraints: [
            { propertyName: "capacity", constraint: ">=", value: "1" },
          ],
        },
      ],
    },
  },
  domainEnums: { VehicleType: ["Truck", "Van", "Bike"] },
} as any;

/** Questions like those of a generation job with the status "User input required". */
export const EXAMPLE_MISSING_VALUES = [
  {
    id: "example",
    type: "statePreparation",
    question: "Which state should be prepared?",
  },
  {
    id: "example",
    type: "size",
    question: "How many qubits should the state have?",
  },
];

const NUM_SHOTS = 1024;

/** Two entangled qubits (Bell state): only 00 and 11 are measured, each about half of the time. */
const EXAMPLE_COUNTS = { 0: 519, 3: 505 };

/** Pages of the execution dialog that the tour shows. */
export type ExecutionPage = "deploy" | "job" | "execute" | "result";

/** Display values of the execution dialog for a page of the tour. */
export const exampleExecution = (page: ExecutionPage) => {
  const isFinished = page === "result";
  return {
    step: { deploy: 1, job: 2, execute: 3, result: 3 }[page],
    executed: isFinished,
    simulatorWarning: false,
    selectedDevice: "aer_simulator",
    provider: "IBM",
    numShots: NUM_SHOTS,
    accessToken: "",
    errorMessage: "",
    progress: isFinished ? 100 : 0,
    chartData: isFinished
      ? Object.entries(EXAMPLE_COUNTS).map(([register, count]) => ({
          register: Number(register),
          value: (count / NUM_SHOTS) * 100,
        }))
      : [],
  };
};
