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
    readySelector: '[data-tour="templates-modal"]',
    steps: [
      { target: '[data-tour="templates-modal"]', content: "Your saved templates live here.", placement: "center" },
      { target: '[data-tour="templates-search"]', content: "Filter templates by name or description." },
      { target: '[data-tour="templates-import"]', content: "Import a template from a JSON file." },
      { target: '[data-tour="templates-row"]', content: "Click the preview to change its image, then edit name, author and description." },
      { target: '[data-tour="templates-save"]', content: "Changes only apply when you press Save Changes. Cancel discards them." },
    ],
  },

  //TODO: add other tours
};