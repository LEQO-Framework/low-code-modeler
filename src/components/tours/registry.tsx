import { Step } from "react-joyride";

export type TourId =
  | "main"
  | "templates"
  | "domainProfiles"
  | "algorithmDetection"
  | "modelGeneration"
  | "history"
  | "modelTransformation";

// where tour was started from
export type Origin = "hub" | "modal" | "url" | "menu";


export interface TourEnv {
  openModal: (id: TourId) => void;
  closeModal: (id: TourId) => void;
}

export interface TourStep extends Step {
  /** Runs before the step is shown. Replaces the `index === 4` checks. */
  before?: (env: TourEnv) => void | Promise<void>;
}

export interface TourDef {
  id: TourId;
  title: string;          // shown in the help menu
  group: string;          // "User Templates", "AI Features", …
  description?: string;   // one line description for feature hub
  steps: TourStep[];
  readySelector?: string; // has to exist before step 0 is shown
}

/** For tours inside modals with tabs: click an element (e.g. a tab) before a step. */
const click = (selector: string) => () => {
  document.querySelector<HTMLElement>(selector)?.click();
};

export const tours: Record<TourId, TourDef> = {
  main: { 
    id: "main", 
    title: "Editor basics", 
    group: "Basics", 
    steps: [],
  },

  templates: {
    id: "templates",
    title: "Template Library",
    group: "User Templates",
    description: "Edit, import and export your saved templates.",
    readySelector: '[data-tour="templates-modal"]',
    steps: [
      { target: '[data-tour="templates-modal"]', content: "Your saved templates live here.", placement: "center" },
      { target: '[data-tour="templates-search"]', content: "Filter templates by name or description." },
      { target: '[data-tour="templates-import"]', content: "Import a template from a JSON file." },
      { target: '[data-tour="templates-row"]', content: "Click the preview to change its image, then edit name, author and description." },
      { target: '[data-tour="templates-save"]', content: "Changes only apply when you press Save Changes. Cancel discards them." },
    ],
  },

  //TODOs:
  // show what adding a domain block or enum looks like (i.e. click "add block" button and then undo it after that tutorial step, so no block is actually created)
  domainProfiles: {
    id: "domainProfiles",
    title: "Profile Manager",
    group: "Domain Profiles",
    description: "Create your own domain profiles.",
    readySelector: '[data-tour="domainProfiles-modal"]',
    steps: [
      {
        target: '[data-tour="domainProfiles-modal"]',
        placement: "center",
        content:
          "A domain profile is a set of your own blocks and enums. You can save it, share it and reuse it.",
        before: click('[data-tour="dp-tab-create"]'),
      },
      {
        target: '[data-tour="dp-tabs"]',
        placement: "bottom-start",
        content:
          "There are two tabs: Saved Profiles lists all profiles you have stored. Create Profile (Edit Profile when you edit one) is where you can build a profile.",
        before: click('[data-tour="dp-tab-create"]'),
      },
      {
        target: '[data-tour="dp-name"]',
        content: "Give the profile a name. Each name can only be used once.",
        before: click('[data-tour="dp-tab-create"]'),
      },
      {
        target: '[data-tour="dp-actions"]',
        content:
          "Load a profile from a shared repository (pick a domain and a revision), import one from a JSON file, or export the current one.",
        before: click('[data-tour="dp-tab-create"]')
      },
      {
        target: '[data-tour="dp-blocks"]',
        content:
          "Domain blocks are the building blocks of your profile. Each row in this table is one block.",
        before: click('[data-tour="dp-tab-create"]')
      },
      {
        target: '[data-tour="dp-add-block"]',
        content: 
          "Add Domain Block creates a new, empty domain block.",
        before: click('[data-tour="dp-tab-create"]')
      },
      {
        target: '[data-tour="dp-first-block"]',
        placement: "bottom",
        content:
          "For each block a name and a category are required; missing fields are marked red. Icon, inputs, outputs, properties, constraints and mappings can be configured in the same row.",
        before: click('[data-tour="dp-tab-create"]')
      },
      {
        target: '[data-tour="dp-enums"]',
        content:
          "Domain enums are lists of values. Once defined, they can be used as a type for inputs, outputs and properties of domain blocks.",
        // Back from the "Saved Profiles" step has to switch the tab again.
        before: click('[data-tour="dp-tab-create"]'),
      },
      {
        target: '[data-tour="dp-add-enum"]',
        content: "Add Domain Enum creates a new, empty enum.",
        before: click('[data-tour="dp-tab-create"]')
      },
      {
        target: '[data-tour="dp-first-enum"]',
        placement: "bottom",
        content:
          "Each enum needs a name and its values. As soon as it has a valid name, it can be selected as a type.",
        before: click('[data-tour="dp-tab-create"]')
      },
      {
        target: '[data-tour="dp-save-profile"]',
        content:
          "Pressing Save Profile saves the profile you are editing. It stays disabled while there are errors or the profile name is not valid.",
        before: click('[data-tour="dp-tab-create"]')
      },
      {
        target: '[data-tour="dp-saved-list"]',
        content: "Here all your saved profiles are listed. You can edit, duplicate, export, delete or reorder them here.",
        before: click('[data-tour="dp-tab-saved"]'),
      },
      {
        target: '[data-tour="dp-save-changes"]',
        content:
          "Deleting and reordering only take effect when you press Save Changes. Cancel discards them.",
        before: click('[data-tour="dp-tab-saved"]'),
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
      },
      {
        target: '[data-tour="algo-input"]',
        content:
          "Enter the problem you want to solve here. Semantic search matches your description to quantum algorithms (which may incur usage costs).",
        before: click('[data-tour="algo-next-step-1"]')
      },
      {
        target: '[data-tour="algo-find"]',
        content:
          "Click Find Algorithms to search for matches. If an OpenAI Token as been entered in Configuration -> Low-Code-Endpoints -> OpenAI Token, this search is performed using an Open Ai model. ",
      },
      {
        target: '[data-tour="algo-find"]',
        content:
          "If no token has been entered, you can manually search a list of all available algorithms offline.",
        before: click('[data-tour="algo-find"]')
      },
      {
        target: '[data-tour="algo-results"]',
        content:
          "You can review the matched algorithms here.",
        before: click('[data-tour="algo-find"]')
      },
      {
        target: '[data-tour="algo-results-buttons"]',
        content:
          "Load a flow into the editor by clicking Select; open its pattern diagram and references by clicking View Pattern Graph.",
      },
    ],
  },

  modelGeneration: {
    id: "modelGeneration",
    title: "Model Generation",
    group: "AI Features",
    description: "Generate a model from a prompt.",
    readySelector: '[data-tour="modelGeneration-modal"]',
    steps: [
    ],
  },

  modelTransformation: {
    id: "modelTransformation",
    title: "Model Transformation",
    group: "Transformation & Execution",
    description: "Transform and execute your model.",
    readySelector: '[data-tour="modelTransformation-modal"]',
    steps: [
    ],
  },

  history: {
    id: "history",
    title: "History",
    group: "Transformation & Execution",
    description: "Track execution jobs, load models, and view reports.",
    readySelector: '[data-tour="history-modal"]',
    steps: [
    ],
  },
};