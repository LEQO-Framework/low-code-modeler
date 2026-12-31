import React from "react";
import { Node } from "reactflow";
import { shallow } from "zustand/shallow";
import { useStore } from "@/config/store";
import { AddNodePanel } from "./panels";
import type { PaletteView } from "./tours/exampleData";

type PanelProps = {
  onAddNode?: (
    def: any,
    customPosition?: { x: number; y: number },
    pluginData?: any,
  ) => void;
  onPlaceNode?: (
    data: Record<string, string>,
    point?: { x: number; y: number },
  ) => boolean;
  tourView?: PaletteView | null;
  starterGuide?: React.ReactNode;
};

const selector = (state: { selectedNode: Node | null }) => ({
  selectedNode: state.selectedNode,
});

export const Palette = ({
  onAddNode,
  onPlaceNode,
  tourView,
  starterGuide,
}: PanelProps) => {
  const { selectedNode } = useStore(selector, shallow);
  const CurrentPanel = getPanel(selectedNode?.type || "");

  return (
    <div className="bg-gray-100 border-gray-200 ">
      <CurrentPanel
        onAddNode={onAddNode}
        onPlaceNode={onPlaceNode}
        tourView={tourView}
        starterGuide={starterGuide}
      />
    </div>
  );
};

const getPanel = (_type: string): React.ComponentType<PanelProps> => {
  return AddNodePanel;
};
