import { Step } from "react-joyride";

export type TourId =
  | "main"
  | "templates";

  // add the following ids as needed
  // | "domainProfiles"
  // | "algorithmDetection"
  // | "modelGeneration"
  // | "history"
  // | "transformation";

/** Things a tour may need from App. App passes these in once. */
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
  steps: TourStep[];
  /** Selector that has to exist before step 0 can be shown. */
  readySelector?: string;
}

export const tours: Record<TourId, TourDef> = {
  main: { 
    id: "main", 
    title: "Editor basics", 
    group: "Basics", 
    steps: [
      {
        target: ".toolbar-container",
        content:
          "This is the toolbar where you can save, restore, or send your diagrams.",
      },
      {
        target: ".backend-button",
        content:
          "This transforms the model into QASM code or workflows, which can then be executed on quantum devices or on a workflow engine.",
      },
      {
        target: ".palette-container",
        content:
          "This is the palette, where you can drag and drop blocks. Quantum blocks are depicted in blue and classical blocks are depicted in orange.",
        placement: "right",
      },
      {
        target: ".react-flow__pane",
        content: "This is the main diagram canvas.",
        placement: "top-start",
      },
      {
        target: ".experience-mode",
        content:
          "This panel allows you to configure the editor based on your preferences.",
        placement: "right",
      },
      {
        target: ".classical-node",
        content: "This is a classical node that requires a value.",
      },
      {
        target: ".grand-parent",
        content:
          "This value is then encoded via the state preparation block into a quantum state.",
      },
      {
        target: ".currentPanel-container",
        content:
          "This is the properties panel, where you can configure the properties of blocks or the model.",
        placement: "left",
      },
      {
        target: ".toolbar-container",
        content:
          "Qonstruct contains several features which can be accessed via the toolbar.",
      },
    ],
  },

  templates: {
    id: "templates",
    title: "Template Library",
    group: "User Templates",
    readySelector: '[data-tour="templates-modal"]',
    steps: [
      { target: '[data-tour="templates-modal"]', content: "Your saved templates live here.", placement: "center" },
      { target: '[data-tour="templates-search"]', content: "Filter templates by name or description." },
      { target: '[data-tour="templates-import"]', content: "Import a template from a JSON file." },
      { target: '[data-tour="templates-row"]', content: "Click the preview to change its image, then edit name, author and description." },
      { target: '[data-tour="templates-save"]', content: "Changes only apply when you press Save Changes. Cancel discards them." },
    ],
  },
  
} as const;