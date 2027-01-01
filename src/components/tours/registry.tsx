import { Step } from "react-joyride";
import { templates } from "../../constants";
import type { ExecutionPage, PaletteView } from "./exampleData";
import { clickTarget, findTarget, tourTarget, wait, waitFor } from "./dom";

export type TourId =
  | "main"
  | "files"
  | "configuration"
  | "templates"
  | "domainProfiles"
  | "algorithmDetection"
  | "modelGeneration"
  | "history"
  | "modelTransformation"
  | "execution";

// where tour was started from
export type Origin = "hub" | "modal" | "url" | "menu";


export interface TourEnv {
  openModal: (id: TourId) => void;
  closeModal: (id: TourId) => void;
  /** Replaces the diagram with the example (a Number without value); the user's diagram is kept. */
  loadExample: () => Promise<void>;
  /** Enters a value into the example unless the user already did. */
  completeExample: () => Promise<void>;
  /** Brings back the diagram that was open before `loadExample`. */
  restoreDiagram: () => void;
  /** Shows a page of the Algorithm Detection dialog without starting a search. */
  showAlgorithmStep: (step: number) => void;
  /** Shows an example profile in the Profile Manager instead of the user's input. */
  showProfileExample: (show: boolean) => void;
  /** Shows an example in the template library while the user has no templates. */
  showTemplateExample: (show: boolean) => void;
  /** Opens a category of the palette; null shows the user's own state again. */
  showPalette: (view: PaletteView | null) => void;
  /** Shows the questions of an example generation job, or the prompt again. */
  showMissingValues: (show: boolean) => void;
  /** Shows the execution dialog with example data; null shows the user's own state again. */
  showExecution: (page: ExecutionPage | null) => void;
}

export interface TourStep extends Step {
  /** Runs before the step is shown. Replaces the `index === 4` checks. */
  before?: (env: TourEnv) => void | Promise<void>;
  /** For steps where the user does something: continues as soon as this is true. */
  isDone?: () => boolean;
}

export interface TourDef {
  id: TourId;
  title: string;          // shown in the help menu
  group: string;          // "User Templates", "AI Features", …
  description?: string;   // one line description for feature hub
  steps: TourStep[];
  readySelector?: string; // has to exist before step 0 is shown
  /** Runs before the dialog of the tour is opened. */
  prepare?: (env: TourEnv) => Promise<void>;
  /** Runs when the tour ends for any reason; undoes what the steps changed. */
  cleanup?: (env: TourEnv, origin: Origin) => void;
}

/** For tours inside modals with tabs: click an element (e.g. a tab) before a step. */
const click = (name: string) => () => clickTarget(name);

/** The toolbar scrolls sideways on narrow screens. */
const scrollToTarget = (name: string) => () =>
  findTarget(name)?.scrollIntoView({ block: "nearest", inline: "center" });

/** Hides a dialog to show what is behind it. It stays open, so entered values are kept. */
const setDialogHidden = (name: string, hidden: boolean) => {
  const dialog = findTarget(name)?.closest<HTMLElement>(".modal");
  if (dialog) dialog.style.visibility = hidden ? "hidden" : "";
};

/** Number block of the example diagram (`tutorial` in config/site.ts). */
export const EXAMPLE_NUMBER_ID = "086a4f77-2562-44d3-b0df-7cfe83ae369a";

const EXAMPLE_ISSUE = `${tourTarget("mt-issues")} button`;

const showIssues = async (env: TourEnv) => {
  if (document.querySelector(EXAMPLE_ISSUE)) return;
  env.closeModal("modelTransformation");
  await env.loadExample();
  env.openModal("modelTransformation");
};

const showExampleNode = async (env: TourEnv) => {
  const issue = document.querySelector<HTMLElement>(EXAMPLE_ISSUE);
  if (issue) issue.click();
  else env.closeModal("modelTransformation");
  await wait(750); // the canvas moves to the block
};

const showFixedModel = async (env: TourEnv) => {
  await env.completeExample();
  env.closeModal("modelTransformation");
  env.openModal("modelTransformation");
  await wait(50);
};

const showSendDialog = async (env: TourEnv) => {
  if (findTarget("mt-send")) return;
  if (!findTarget("mt-continue")) {
    env.openModal("modelTransformation");
    await waitFor(tourTarget("mt-continue")).catch(() => undefined);
  }
  await clickTarget("mt-continue");
};

export const tours: Record<TourId, TourDef> = {
  main: { 
    id: "main", 
    title: "Editor basics", 
    group: "Basics", 
    description: "Main tutorial: toolbar, palette, canvas and panels.",
    steps: [],
  },

  files: {
    id: "files",
    title: "Open, Save & Upload",
    group: "Start",
    description: "Open, save, export and upload your models.",
    steps: [
      {
        target: '[data-tour="toolbar-new"]',
        content: "Start a new, empty diagram. You are asked first if the canvas is not empty.",
        before: scrollToTarget("toolbar-new"),
      },
      {
        target: '[data-tour="toolbar-open"]',
        content:
          "Open a diagram you saved before, a solution of a pattern, or an OpenQASM program, which is turned into blocks.",
        before: scrollToTarget("toolbar-open"),
      },
      {
        target: '[data-tour="toolbar-save"]',
        content:
          "Save the diagram as a file, export it as an SVG image, or save it as a template to reuse it in other models.",
        before: scrollToTarget("toolbar-save"),
      },
      {
        target: '[data-tour="toolbar-upload"]',
        content:
          "Upload the model to GitHub, or upload it as the solution of a pattern. The repository and token are set in Configuration → GitHub.",
        before: scrollToTarget("toolbar-upload"),
      },
    ],
  },

  configuration: {
    id: "configuration",
    title: "Configuration",
    group: "Start",
    description: "Set up the editor, services and tokens.",
    readySelector: '[data-tour="configuration-modal"]',
    steps: [
      {
        target: '[data-tour="configuration-modal"]',
        placement: "center",
        content:
          "Here you adapt the editor and connect the services it uses. Hover over the i next to a setting for an explanation.",
        before: click("config-tab-editor"),
      },
      {
        target: '[data-tour="config-tab-editor"]',
        content:
          "General: experience level, angle unit and size of the blocks, automatic connections, and the collaboration mode for editing a model together.",
        before: click("config-tab-editor"),
      },
      {
        target: '[data-tour="config-tab-lowCodeEndpoints"]',
        content:
          "Execution: addresses of the services that compile the model, run circuits, and deploy and run workflows.",
        before: click("config-tab-lowCodeEndpoints"),
      },
      {
        target: '[data-tour="config-tab-ai"]',
        content:
          "AI Features: the OpenAI token is used by Algorithm Detection, the Mistral token by Model Generation.",
        before: click("config-tab-ai"),
      },
      {
        target: '[data-tour="config-tab-patternEndpoints"]',
        content:
          "Knowledge Bases: addresses of the Pattern Atlas and the QC Atlas, which provide patterns and quantum algorithms.",
        before: click("config-tab-patternEndpoints"),
      },
      {
        target: '[data-tour="config-tab-github"]',
        content: "GitHub: the repository, branch and token that Upload to GitHub uses.",
        before: click("config-tab-github"),
      },
      {
        target: '[data-tour="config-save"]',
        content: "Changes only apply when you press Save. Cancel discards them.",
      },
    ],
  },

  templates: {
    id: "templates",
    title: "Template Library",
    group: "User Templates",
    description: "Save models as your own reusable blocks.",
    readySelector: '[data-tour="templates-modal"]',
    prepare: async (env) => env.showTemplateExample(true),
    cleanup: (env) => {
      setDialogHidden("templates-modal", false);
      env.showTemplateExample(false);
      env.showPalette(null);
    },
    steps: [
      {
        target: '[data-tour="templates-modal"]',
        placement: "center",
        content:
          "User templates are your own blocks. You save a whole model as a template, and it becomes a new block that you can add to other models. This dialog is where you manage them.",
        before: () => setDialogHidden("templates-modal", false),
      },
      {
        target: '[data-tour="toolbar-save"]',
        content:
          "To create one, build a model on the canvas and choose Save as Template here. The whole model is saved, with the name and description from Model Information.",
        before: () => {
          setDialogHidden("templates-modal", true);
          scrollToTarget("toolbar-save")();
        },
      },
      {
        target: '[data-tour="palette-user-templates"]',
        placement: "right",
        content:
          "Your template is then a block here in the palette, under Templates → User Templates. Drag it onto the canvas to add the saved model to your current one. It is inserted as a group; your other blocks stay.",
        before: (env) => {
          setDialogHidden("templates-modal", true);
          env.showPalette({ category: templates, subcategory: "User Templates" });
        },
      },
      {
        target: '[data-tour="templates-row"]',
        content:
          "The library lists all your templates. Click the preview to change its image, or edit name, author and description. You can also export a template as a file or delete it.",
        before: () => setDialogHidden("templates-modal", false),
      },
      {
        target: '[data-tour="templates-search"]',
        content: "Filter templates by name or description.",
      },
      {
        target: '[data-tour="templates-import"]',
        content: "Import templates from JSON files, for example ones that others exported.",
      },
      {
        target: '[data-tour="templates-save"]',
        content: "Changes only apply when you press Save Changes. Cancel discards them.",
      },
    ],
  },

  domainProfiles: {
    id: "domainProfiles",
    title: "Profile Manager",
    group: "Domain Profiles",
    description: "Create your own domain profiles.",
    readySelector: '[data-tour="domainProfiles-modal"]',
    // An example profile is shown during the whole tour, so the dialog keeps its size.
    prepare: async (env) => env.showProfileExample(true),
    cleanup: (env) => {
      findTarget("dp-tab-create")?.click();
      env.showProfileExample(false);
    },
    steps: [
      {
        target: '[data-tour="domainProfiles-modal"]',
        placement: "center",
        content:
          "A domain profile is a set of your own blocks and enums for one field of application. You can save it, share it and reuse it. This tour shows a small example profile for logistics.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-tabs"]',
        placement: "bottom-start",
        content:
          "There are two tabs: Saved Profiles lists all profiles you have stored. Create Profile (Edit Profile when you edit one) is where you can build a profile.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-name"]',
        content: "Give the profile a name, here Logistics. Each name can only be used once.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-actions"]',
        content:
          "Load a profile from a shared repository (pick a domain and a revision), import one from a JSON file, or export the current one.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-blocks"]',
        content:
          "Domain blocks are the building blocks of your profile. Each row in this table is one block. The example has one block, Vehicle.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-add-block"]',
        content: 
          "Add Domain Block creates a new, empty domain block.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-first-block"]',
        placement: "bottom",
        content:
          "The block Vehicle is a data type with two properties: its type and its capacity, which must be at least 1. Name and category are required; missing fields are marked red.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-enums"]',
        content:
          "Domain enums are lists of values to choose from. Once defined, they can be used as the type of a property of a domain block.",
        // Back from the "Saved Profiles" step has to switch the tab again.
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-add-enum"]',
        content: "Add Domain Enum creates a new, empty enum.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-first-enum"]',
        placement: "bottom",
        content:
          "The enum VehicleType has the values Truck, Van and Bike. The property type of the block Vehicle uses it, so you can only choose one of these values there.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-save-profile"]',
        content:
          "Pressing Save Profile saves the profile you are editing. It stays disabled while there are errors or the profile name is not valid.",
        before: click("dp-tab-create"),
      },
      {
        target: '[data-tour="dp-saved-list"]',
        content: "Here all your saved profiles are listed. Search them by name. You can edit, duplicate, export, delete or reorder them here.",
        before: click("dp-tab-saved"),
      },
      {
        target: '[data-tour="dp-save-changes"]',
        content:
          "Deleting and reordering only take effect when you press Save Changes. Cancel discards them.",
        before: click("dp-tab-saved"),
      },
    ],
  },

  algorithmDetection: {
    id: "algorithmDetection",
    title: "Algorithm Detection",
    group: "AI Features",
    description: "Find a quantum algorithm for a given problem.",
    readySelector: '[data-tour="algorithmDetection-modal"]',
    steps: [
      {
        target: '[data-tour="algorithmDetection-modal"]',
        placement: "center",
        content:
          "Describe a problem in plain language to find matching quantum algorithms and load a starting flow onto the canvas.",
        before: (env) => env.showAlgorithmStep(1),
      },
      {
        target: '[data-tour="algo-input"]',
        content:
          "Enter the problem you want to solve here. Semantic search matches your description to quantum algorithms (which may incur usage costs).",
        before: (env) => env.showAlgorithmStep(2),
      },
      {
        target: '[data-tour="algo-find"]',
        content:
          "Find Algorithms searches with an OpenAI model. This requires an OpenAI token in Configuration → AI Features.",
        before: (env) => env.showAlgorithmStep(2),
      },
      {
        target: '[data-tour="algo-find"]',
        content:
          "Without a token, or if the search fails, the button changes to Use Offline Processing. You then get the list of all available algorithms to choose from.",
        before: (env) => env.showAlgorithmStep(2),
      },
      {
        target: '[data-tour="algo-results"]',
        content: "The algorithms found are listed here.",
        // Shown directly: pressing Find Algorithms would start a paid search.
        before: (env) => env.showAlgorithmStep(3),
      },
      {
        target: '[data-tour="algo-results-buttons"]',
        content:
          "Load a flow into the editor by clicking Select; open its pattern diagram and references by clicking View Pattern Graph.",
        before: (env) => env.showAlgorithmStep(3),
      },
    ],
  },

  modelGeneration: {
    id: "modelGeneration",
    title: "Model Generation",
    group: "AI Features",
    description: "Generate a model from a prompt.",
    readySelector: '[data-tour="modelGeneration-modal"]',
    cleanup: (env) => env.showMissingValues(false),
    steps: [
      {
        target: '[data-tour="modelGeneration-modal"]',
        placement: "center",
        content:
          "Generate a quantum model consisting of the available low-code blocks from a natural-language prompt.",
      },
      {
        target: '[data-tour="gen-prompt"]',
        content:
          "Describe the flow, circuit, or workflow you want to generate.",
      },
      {
        target: '[data-tour="gen-mode"]',
        content:
          "Compact generates a model of high-level blocks, such as encodings, operators and algorithms. Circuit-Level then also replaces these blocks with the individual qubits and gates they consist of.",
      },
      {
        target: '[data-tour="gen-submit"]',
        content:
          "Submit Prompt starts a generation job and closes the modal; rejected prompts notify you via an error message. This requires a Mistral token in Configuration → AI Features.",
        before: (env) => env.showMissingValues(false),
      },
      {
        target: '[data-tour="gen-missing-values"]',
        content:
          "If details are missing in your prompt, such as qubit counts, states, angles or masks, the job waits with the status User input required. Open these questions in the History with Add Required Values. This is an example.",
        before: (env) => env.showMissingValues(true),
      },
      {
        target: '[data-tour="gen-generate"]',
        content:
          "Generate Model continues the job with your answers. When it is finished, load the model from the History.",
        before: (env) => env.showMissingValues(true),
      },
    ],
  },

  modelTransformation: {
    id: "modelTransformation",
    title: "Model Transformation",
    group: "Transformation & Execution",
    description: "Transform and execute your model.",
    readySelector: '[data-tour="modelTransformation-modal"]',
    // The tour works on an example with one error, so every step can be shown.
    prepare: (env) => env.loadExample(),
    cleanup: (env, origin) => {
      env.closeModal("modelTransformation");
      env.restoreDiagram();
      // Started from the dialog: show it again, now for the user's own diagram.
      if (origin === "modal") {
        setTimeout(() => env.openModal("modelTransformation"), 300);
      }
    },
    steps: [
      {
        target: '[data-tour="modelTransformation-modal"]',
        placement: "center",
        content:
          "Model Transformation turns your model into a workflow or a quantum circuit that can be executed. This tour uses a small example; your own diagram comes back at the end.",
        before: showIssues,
      },
      {
        target: '[data-tour="mt-issues"]',
        content:
          "First, the model is checked. Errors have to be fixed, warnings can be ignored. This example has one error: a Number block without a value. Click the block name to jump to it.",
        before: showIssues,
        spotlightClicks: true,
        disableOverlayClose: true,
        isDone: () => !findTarget("mt-issues"),
      },
      {
        target: `.react-flow__node[data-id="${EXAMPLE_NUMBER_ID}"]`,
        content:
          "This is the block with the error. Enter a whole number, for example 5, and click Next. If you leave it empty, the tour fills it in.",
        before: showExampleNode,
        spotlightClicks: true,
        disableOverlayClose: true,
      },
      {
        target: '[data-tour="mt-continue"]',
        content: "The error is gone, so you can now continue with the transformation.",
        before: showFixedModel,
      },
      {
        target: '[data-tour="mt-compilation-target"]',
        content:
          "Choose what the model is transformed into: a workflow, an OpenQASM3 circuit or Qiskit code.",
        before: showSendDialog,
      },
      {
        target: '[data-tour="mt-compilation-target"]',
        content:
          "Workflow: a process that a workflow engine such as Camunda runs step by step. It can combine quantum circuits with classical tasks, for example Python code or machine learning.",
        before: showSendDialog,
      },
      {
        target: '[data-tour="mt-compilation-target"]',
        content:
          "OpenQASM3: the code of a single quantum circuit, which runs on a simulator or a quantum computer. It is not available for models with placeholders, Python code or machine learning blocks.",
        before: showSendDialog,
      },
      {
        target: '[data-tour="mt-compilation-target"]',
        content:
          "Qiskit: Python code that builds and simulates the circuit with Qiskit. If the model contains blocks that are not supported, they are listed here and Qiskit cannot be selected.",
        before: showSendDialog,
      },
      {
        target: '[data-tour="mt-send"]',
        content: "Send starts the transformation. Cancel closes the dialog without sending anything.",
        before: showSendDialog,
      },
      {
        target: '[data-tour="toolbar-history"]',
        content:
          "You find the transformed models in the History. From there you can open the results and execute them.",
        before: (env) => {
          env.closeModal("modelTransformation");
          scrollToTarget("toolbar-history")();
        },
      },
    ],
  },

  history: {
    id: "history",
    title: "History",
    group: "Transformation & Execution",
    description: "Track execution jobs, load models, and view reports.",
    readySelector: '[data-tour="history-modal"]',
    steps: [
      {
        target: '[data-tour="history-modal"]',
        placement: "center",
        content:
          "History tracks past and running model generation and execution jobs.",
      },
      {
        target: '[data-tour="history-tabs"]',
        content:
          "Switch between the generated models and the executed models.",
      },
      {
        target: '[data-tour="history-refresh"]',
        content: "Fetches the latest status of all jobs.",
      },
      {
        target: '[data-tour="history-generation-table"]',
        content:
          "In the Generation tab, inspect prompts, statuses, and semantic scores. Load generated models, supply missing values, or open the PDF pipeline Report.",
        before: click("history-generation")
      },
      {
        target: '[data-tour="history-execution-table"]',
        content:
          "In the Execution tab, open model or result files, check status and creation time, and execute circuits or deploy workflows.",
        before: click("history-execution")
      },
    ],
  },

  execution: {
    id: "execution",
    title: "Circuit Execution",
    group: "Transformation & Execution",
    description: "Run a circuit and read its result.",
    readySelector: '[data-tour="execution-modal"]',
    cleanup: (env) => env.showExecution(null),
    steps: [
      {
        target: '[data-tour="execution-modal"]',
        placement: "center",
        content:
          "This dialog opens when you press Execute Circuit in the History. The tour shows it with example data; nothing is sent or executed.",
        before: (env) => env.showExecution("deploy"),
      },
      {
        target: '[data-tour="exec-deploy"]',
        content:
          "Deploy sends the circuit to Qunicorn, the service that runs it. Its address is set in Configuration → Execution.",
        before: (env) => env.showExecution("deploy"),
      },
      {
        target: '[data-tour="exec-device"]',
        content:
          "Choose where the circuit runs: the quantum device and its provider. aer_simulator is a simulator for circuits with up to 29 qubits.",
        before: (env) => env.showExecution("job"),
      },
      {
        target: '[data-tour="exec-shots"]',
        content:
          "The number of shots is how often the circuit is run and measured. More shots give a more precise result.",
        before: (env) => env.showExecution("job"),
      },
      {
        target: '[data-tour="exec-token"]',
        content: "Enter the access token of your provider here.",
        before: (env) => env.showExecution("job"),
      },
      {
        target: '[data-tour="exec-create"]',
        content: "Create prepares a job with these settings. It does not run yet.",
        before: (env) => env.showExecution("job"),
      },
      {
        target: '[data-tour="exec-execute"]',
        content: "Execute runs the job. The bar shows the progress; on real devices this can take a while.",
        before: (env) => env.showExecution("execute"),
      },
      {
        target: '[data-tour="exec-result"]',
        content:
          "The result shows how often each value was measured, in percent. In this example, two entangled qubits were measured: 0 (00) and 3 (11) each occur about half of the time, 1 (01) and 2 (10) never.",
        before: (env) => env.showExecution("result"),
      },
      {
        target: '[data-tour="exec-execute"]',
        content: "Rerun executes the circuit again with the same settings.",
        before: (env) => env.showExecution("result"),
      },
    ],
  },
};

/** Every tour except the main one, grouped by toolbar section, in registry order. */
export const subToursByGroup = (): [string, TourDef[]][] => {
  const groups = new Map<string, TourDef[]>();
  for (const t of Object.values(tours)) {
    if (t.id === "main") continue;
    groups.set(t.group, [...(groups.get(t.group) ?? []), t]);
  }
  return [...groups];
};
