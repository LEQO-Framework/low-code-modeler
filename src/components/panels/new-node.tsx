import React, { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  categories as staticCategories,
  Node,
  Template,
  CategoryEntry,
} from "./categories";
import { useStore } from "@/config/store";
import { shallow } from "zustand/shallow";
import * as consts from "../../constants";
import {
  CLASSICAL_OPERATORS_CATEGORY,
  DATA_TYPES_CATEGORY,
  DomainProfile,
  QUANTUM_OPERATORS_CATEGORY,
} from "../modals/domainProfileModal";
import { domainBlockIcon } from "@/lib/domainBlockIcon";
import { useMixedView } from "@/lib/mixedView";
import {
  STARTER_BLOCKS,
  beginnerName,
  simpleExplanation,
} from "@/lib/explorer";
import { NodePreview } from "./nodePreview";
import { loadPreferredAngleUnit } from "@/lib/gateAngles";
import { templateIconSrc } from "@/lib/templatePreview";
import { EXAMPLE_TEMPLATE, type PaletteView } from "../tours/exampleData";

const selector = (state: {
  compact: boolean;
  experienceLevel: string;
  completionGuaranteed: boolean;
  userTemplates: Template[];
  domainProfile: string;
  allDomainProfiles: DomainProfile[];
}) => ({
  experienceLevel: state.experienceLevel,
  compact: state.compact,
  completionGuaranteed: state.completionGuaranteed,
  userTemplates: state.userTemplates,
  domainProfile: state.domainProfile,
  allDomainProfiles: state.allDomainProfiles,
});

const categoryIcons: Record<string, string> = {
  [consts.boundaryNodes]: "BoundaryNodes.png",
  [consts.circuitLevelNodes]: "CircuitLevelNodes.png",
  [consts.controlStructureNodes]: "ControlStructureNodes.png",
  [consts.customOperators]: "CustomOperators.png",
  [consts.operator]: "Operators.png",
  [consts.dataTypes]: "DataTypes.png",

  [consts.machineLearningNodes]: "MLElements.svg",

  [consts.templates]: "Templates.png",

  // operator categories of a domain profile
  [CLASSICAL_OPERATORS_CATEGORY]: "ClassicalOperators.svg",
  [QUANTUM_OPERATORS_CATEGORY]: "QuantumOperators.svg",
};

const nodeName = (node: Node) =>
  typeof (node.displayName ?? node.label) === "string"
    ? (node.displayName ?? node.label)
    : "";

/**
 * Blocks whose palette picture is a small symbol (gates, qubit, splitter/merger,
 * templates). All other pictures show a whole block with fields and text, which is only
 * readable at the full width of the palette.
 */
const COMPACT_TILE_TYPES = new Set<string>([
  consts.GateNode,
  consts.QubitNode,
  consts.SplitterNode,
  consts.MergerNode,
  consts.templates,
]);

const countBadge = (count: number) => (
  <span className="shrink-0 rounded-full bg-gray-200 px-2 text-[11px] font-medium text-gray-600">
    {count}
  </span>
);

interface AddNodePanelProps {
  onAddNode?: (def: any, customPosition?: { x: number; y: number }, pluginData?: any) => void;
  /**
   * Adds a block from its drag data, as if it was dropped at the given screen point
   * (or in the middle of the canvas without one). Returns false if nothing was added,
   * e.g. because the point is outside the canvas.
   */
  onPlaceNode?: (
    data: Record<string, string>,
    point?: { x: number; y: number },
  ) => boolean;
  /** Set while a tour shows the palette; replaces the open category and the search. */
  tourView?: PaletteView | null;
  /** Shown to beginners above the first blocks. */
  starterGuide?: React.ReactNode;
}

export const AddNodePanel = ({
  onAddNode,
  onPlaceNode,
  tourView,
  starterGuide,
}: AddNodePanelProps) => {
  const mixedView = useMixedView();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeSubcategories, setActiveSubcategories] = useState<Set<string>>(
    new Set(),
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const {
    completionGuaranteed,
    compact,
    experienceLevel,
    userTemplates,
    domainProfile,
    allDomainProfiles,
  } = useStore(selector, shallow);

  // select correct categories (based on domainProfile)
  const categories = useMemo(() => {
    const domainProfileNames = allDomainProfiles.map((p) => p.name);
    const index = domainProfileNames.indexOf(domainProfile);
    let baseCategories: Record<string, CategoryEntry>;
    if (index > -1) {
      baseCategories = allDomainProfiles[index].domainBlocks;
    } else {
      baseCategories = staticCategories;
    }
    const shownTemplates =
      userTemplates.length === 0 && tourView?.category === consts.templates
        ? [EXAMPLE_TEMPLATE]
        : userTemplates;
    // no user templates: only return standard templates (baseCategories)
    if (shownTemplates.length === 0) return baseCategories;

    // else: deep copy of staticCategories + user templates as Subcategory
    return {
      ...baseCategories,
      [consts.templates]: {
        ...baseCategories[consts.templates],
        content: {
          "Standard Templates": baseCategories[consts.templates]?.content,
          // Shows the preview of each model (or a schematic of it) instead of a generic icon.
          "User Templates": shownTemplates.map((template) => ({
            ...template,
            displayName: template.name || template.label,
            icon: templateIconSrc(template),
          })),
        },
      },
    };
  }, [userTemplates, domainProfile, allDomainProfiles, tourView]);

  // Show the block that a tour talks about.
  useEffect(() => {
    const target = tourView?.block
      ? "palette-block"
      : tourView?.subcategory && "palette-user-templates";
    if (!target) return;
    const scrollToTarget = () => {
      const aside = asideRef.current;
      const element = aside?.querySelector(`[data-tour="${target}"]`);
      if (!aside || !element) return;
      const area = aside.getBoundingClientRect();
      const { top, height } = element.getBoundingClientRect();
      aside.scrollTop +=
        top - area.top - Math.max((area.height - height) / 2, 0);
    };
    scrollToTarget();
    // The pictures of the blocks above load later and move the block down.
    const timers = [150, 400, 800].map((ms) =>
      window.setTimeout(scrollToTarget, ms),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [tourView]);

  const defaultOpenSubcategories = useMemo(() => {
    const open = new Set<string>();

    Object.entries(categories).forEach(([category, { content }]) => {
      if (!content || Array.isArray(content)) return;

      Object.keys(content).forEach((subcategory) => {
        open.add(`${category}-${subcategory}`);
      });
    });

    return open;
  }, [categories]);

  useEffect(() => {
    setActiveSubcategories(defaultOpenSubcategories);
  }, [defaultOpenSubcategories]);

  // Define mock inputs/outputs for ML plugins (until Plugin Runner metadata is available)
  const getMockPluginMetadata = (node: any, pluginName: string) => {
    switch (pluginName) {
      case "Classical Clustering":
        return {
          dataInputs: [
            {
              parameter: "entityPointsUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "numberOfClusters",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "relativeResidual",
              data_type: "float",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "maxIterations",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
          ],
          dataOutputs: [
            {
              name: "Cluster Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
            {
              name: "Visualization",
              data_type: "plot",
              content_type: ["text/html"],
              required: false,
            },
          ],
        };
      case "Quantum Clustering":
        return {
          dataInputs: [
            {
              parameter: "entityPointsUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "numberOfClusters",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "tolerance",
              data_type: "float",
              content_type: ["text/plain"],
              required: false,
            },
            {
              parameter: "maxIterations",
              data_type: "int",
              content_type: ["text/plain"],
              required: false,
            },
          ],
          dataOutputs: [
            {
              name: "Cluster Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
            {
              name: "Visualization",
              data_type: "plot",
              content_type: ["text/html"],
              required: false,
            },
          ],
        };

      case "Quantum K-Nearest Neighbours":
        return {
          dataInputs: [
            {
              parameter: "trainingDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "trainingLabelsUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "testDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "k",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
          ],
          dataOutputs: [
            {
              name: "Predicted Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Optics":
        return {
          dataInputs: [
            {
              parameter: "entityPointsUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "method",
              data_type: "string",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "minClusterSize",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "minkowskiPValue",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "metric",
              data_type: "string",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "leafSize",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "algorithm",
              data_type: "string",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "epsilon",
              data_type: "float",
              content_type: ["text/plain"],
              required: false,
            },
            {
              parameter: "minSteepness",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "minSamples",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "maxDistance",
              data_type: "float",
              content_type: ["text/plain"],
              required: false,
            },
          ],
          dataOutputs: [
            {
              name: "Cluster Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Quantum Neural Network":
        return {
          dataInputs: [
            {
              parameter: "trainingDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "trainingLabelsUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "testDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "testDataUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "epochs",
              data_type: "int",
              content_type: ["text/plain"],
              required: false,
            },
          ],
          dataOutputs: [
            {
              name: "Predicted Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Quantum Convolutional Neural Network":
        return {
          dataInputs: [
            {
              parameter: "trainingDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "trainingLabelsUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "testDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "epochs",
              data_type: "int",
              content_type: ["text/plain"],
              required: false,
            },
          ],
          dataOutputs: [
            {
              name: "Predicted Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Quantum Parzen Windows":
        return {
          dataInputs: [
            {
              parameter: "trainingDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "trainingLabelsUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "variant",
              data_type: "string",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "windowSize",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "testDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "testLabelsUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: false,
            },
          ],
          dataOutputs: [
            {
              name: "Predicted Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Variational Quantum Classifier":
        return {
          dataInputs: [
            {
              parameter: "trainingDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "trainingLabelsUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "testDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
          ],
          dataOutputs: [
            {
              name: "Predicted Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Support Vector Machine":
        return {
          dataInputs: [
            {
              parameter: "trainingDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "trainingLabelsUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "testDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
          ],
          dataOutputs: [
            {
              name: "Predicted Labels",
              data_type: "entity/label",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Neural Network":
        return {
          dataInputs: [
            {
              parameter: "trainingDataUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "trainingLabelsUrl",
              data_type: "entity/label",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
          ],
          dataOutputs: [
            {
              name: "Model",
              data_type: "model",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Hybrid Autoencoder":
        return {
          dataInputs: [
            {
              parameter: "trainingPointsUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "embeddingSize",
              data_type: "integer",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "qnnName",
              data_type: "string",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "trainingSteps",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "numberOfQubits ",
              data_type: "int",
              content_type: ["text/plain"],
              required: true,
            },
            {
              parameter: "testPointsUrl",
              data_type: "string",
              content_type: ["text/plain"],
              required: false,
            },
          ],
          dataOutputs: [
            {
              name: "Reduced Data",
              data_type: "entity/vector",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      case "Quantum Kernel Estimator":
        return {
          dataInputs: [
            {
              parameter: "entityPointsUrl",
              data_type: "entity/vector",
              content_type: ["application/json", "text/csv"],
              required: true,
            },
            {
              parameter: "featureMap",
              data_type: "string",
              content_type: ["text/plain"],
              required: false,
            },
          ],
          dataOutputs: [
            {
              name: "Kernel Matrix",
              data_type: "entity/matrix",
              content_type: ["application/json"],
              required: true,
            },
          ],
        };

      default:
        return { dataInputs: [], dataOutputs: [] };
    }
  };

  /** The data a palette entry carries when it is dropped on the canvas. */
  const getDragData = (node: any): Record<string, string> => {
    const data: Record<string, string> = {
      "application/reactflow": node.type ?? "",
      "application/reactflow/dataType": node.dataType ?? "",
      "application/reactflow/label": node.label ?? "",
    };

    // For plugin nodes, store additional metadata
    if (node.type === consts.PluginNode) {
      const pluginName = node.label;
      const mockMetadata = getMockPluginMetadata(node, pluginName);
      data["application/reactflow/pluginData"] = JSON.stringify({
        name: pluginName,
        mockDataInputs: mockMetadata.dataInputs,
        mockDataOutputs: mockMetadata.dataOutputs,
        ...node.pluginData,
      });
    }

    // if node is a custom user template: also pass flow data
    if (node.flowData) {
      data["application/reactflow/templateFlowData"] = JSON.stringify(
        node.flowData,
      );
    }
    return data;
  };

  const onDragStart = (event: React.DragEvent<HTMLDivElement>, node: any) => {
    // a touch gesture is handled by the touch drag below, not by native drag and drop
    if (touchGesture.current) {
      event.preventDefault();
      return;
    }
    Object.entries(getDragData(node)).forEach(([key, value]) =>
      event.dataTransfer.setData(key, value),
    );
    event.dataTransfer.effectAllowed = "move";
  };

  /**
   * Adds a palette entry to the canvas: at a screen point (touch drop) or, without a
   * point, in the middle of the visible canvas (tap, double-click, Enter).
   */
  const placeNode = (node: any, point?: { x: number; y: number }) => {
    if (onPlaceNode) {
      return onPlaceNode(getDragData(node), point);
    }
    if (!point && onAddNode) {
      const pluginData =
        node.type === consts.PluginNode
          ? JSON.parse(getDragData(node)["application/reactflow/pluginData"])
          : null;
      onAddNode(node, undefined, pluginData);
      return true;
    }
    return false;
  };

  // ---- touch: tap adds the block, drag it sideways (or hold it) to drop it on the canvas
  const touchGesture = useRef<{
    node: Node;
    startX: number;
    startY: number;
    dragging: boolean;
    timer: number | undefined;
  } | null>(null);
  const [touchGhost, setTouchGhost] = useState<{
    node: Node;
    x: number;
    y: number;
  } | null>(null);
  const asideRef = useRef<HTMLElement>(null);

  // while a block is dragged with a finger the palette must not scroll
  useEffect(() => {
    const aside = asideRef.current;
    if (!aside) return;
    const onTouchMove = (event: TouchEvent) => {
      if (touchGesture.current?.dragging && event.cancelable) {
        event.preventDefault();
      }
    };
    aside.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => aside.removeEventListener("touchmove", onTouchMove);
  }, []);

  const endTouchGesture = () => {
    if (touchGesture.current?.timer) {
      window.clearTimeout(touchGesture.current.timer);
    }
    touchGesture.current = null;
    setTouchGhost(null);
  };

  const startTouchDrag = (x: number, y: number) => {
    const gesture = touchGesture.current;
    if (!gesture) return;
    gesture.dragging = true;
    navigator.vibrate?.(10);
    setTouchGhost({ node: gesture.node, x, y });
  };

  const tileTouchHandlers = (node: Node) => ({
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      endTouchGesture();
      const { clientX, clientY } = event;
      touchGesture.current = {
        node,
        startX: clientX,
        startY: clientY,
        dragging: false,
        // holding the block still also picks it up
        timer: window.setTimeout(() => startTouchDrag(clientX, clientY), 350),
      };
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
      const gesture = touchGesture.current;
      if (!gesture || event.pointerType !== "touch") return;
      if (gesture.dragging) {
        setTouchGhost({ node: gesture.node, x: event.clientX, y: event.clientY });
        return;
      }
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        // sideways, i.e. towards the canvas: drag the block
        window.clearTimeout(gesture.timer);
        startTouchDrag(event.clientX, event.clientY);
      } else {
        // up/down: the palette scrolls
        endTouchGesture();
      }
    },
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => {
      const gesture = touchGesture.current;
      if (!gesture || event.pointerType !== "touch") return;
      if (gesture.dragging) {
        placeNode(gesture.node, { x: event.clientX, y: event.clientY });
      } else {
        placeNode(gesture.node);
      }
      endTouchGesture();
    },
    onPointerCancel: endTouchGesture,
  });

  /** Picture of a block that is not drawn by NodePreview. */
  const iconSrc = (node: any): string | undefined => {
    if (node.type === consts.EditableNode) return domainBlockIcon(node);
    return Array.isArray(node.icon) ? node.icon[0] : node.icon;
  };

  const angleUnit = loadPreferredAngleUnit();
  const nodePreview = (
    node: any,
    options?: { fitHeight?: boolean; onMeasure?: (aspect: number) => void },
  ) => (
    <NodePreview
      def={node}
      pluginData={
        node.type === consts.PluginNode
          ? JSON.parse(getDragData(node)["application/reactflow/pluginData"])
          : undefined
      }
      angleUnit={angleUnit}
      fallback={nodeName(node)}
      {...options}
    />
  );

  const isNodeVisible = (node: Node) =>
    node.type !== "ancillaNode" &&
    (completionGuaranteed ? node.completionGuaranteed : true) &&
    !!node.compactOptions?.includes(compact);

  const toggleCategory = (category: string) => {
    setActiveCategory((prevCategory) =>
      prevCategory === category ? null : category,
    );
  };

  const toggleSubcategory = (subcategory: string) => {
    setActiveSubcategories((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(subcategory)) {
        newSet.delete(subcategory);
      } else {
        newSet.add(subcategory);
      }
      return newSet;
    });
  };

  const allNodes = Object.values(categories).flatMap(({ content }) => {
    if (Array.isArray(content)) {
      return content;
    }

    if (!content || typeof content !== "object") {
      return [];
    }

    return Object.values(content).flatMap((group) => {
      if (Array.isArray(group)) {
        return group;
      }

      if (!group || typeof group !== "object") {
        return [];
      }

      return Object.values(group).flat();
    });
  });
  const filteredNodes = searchQuery
    ? (() => {
        const query = searchQuery.toLowerCase();

        const prefixMatches: Node[] = [];
        const partialMatches: Node[] = [];

        for (const node of allNodes) {
          const labels = [
            node.label,
            ...(node.displayName ? [node.displayName] : []),
            beginnerName(node.label) ?? "",
            ...(node.aliases ?? []),
          ].map((l) => l.toLowerCase());

          if (!isNodeVisible(node)) continue;

          const startsWithMatch = labels.some((l) => l.startsWith(query));
          const includesMatch =
            !startsWithMatch && labels.some((l) => l.includes(query));

          if (startsWithMatch) prefixMatches.push(node);
          else if (includesMatch) partialMatches.push(node);
        }

        return [...prefixMatches, ...partialMatches];
      })()
    : [];

  // first blocks for beginners; a domain profile may not contain them
  const starterNodes =
    experienceLevel === "explorer"
      ? STARTER_BLOCKS.flatMap(
          (label) =>
            allNodes.find((n) => n.label === label && isNodeVisible(n)) ?? [],
        )
      : [];
  const [starterOpen, setStarterOpen] = useState(true);

  const filterNodeGroup = (nodeGroup: any): Node[] => {
    if (!nodeGroup) {
      return [];
    }

    if (Array.isArray(nodeGroup)) {
      return nodeGroup.filter(isNodeVisible);
    }

    if (typeof nodeGroup !== "object") {
      return [];
    }

    return Object.values(nodeGroup).flatMap((group: any) =>
      filterNodeGroup(group),
    );
  };

  // height / width of each palette picture, measured when it loads
  const [iconAspects, setIconAspects] = useState<Record<string, number>>({});

  /** One block of the palette: a small preview with its name below. */
  const renderTile = (node: Node) => {
    const src = iconSrc(node);
    const pictureKey = src ?? `${node.type}|${node.label}|${experienceLevel}`;
    const setAspect = (aspect: number) =>
      setIconAspects((prev) =>
        prev[pictureKey] === aspect ? prev : { ...prev, [pictureKey]: aspect },
      );
    const name = nodeName(node);
    const isExplorer = experienceLevel === "explorer";
    const simpleName = (isExplorer || mixedView) && beginnerName(node.label);
    // the own term first, the other one below it
    const [mainName, otherName] =
      simpleName && isExplorer ? [simpleName, name] : [name, simpleName];
    const hint = isExplorer && simpleExplanation(node.label)?.hint;
    const isTourBlock = !!tourView?.block && node.label === tourView.block;
    // multi-qubit gates (CNOT, SWAP, Toffoli, ...) are tall and narrow pictures: give
    // them a taller preview so they are not shrunk to a sliver
    const aspect = iconAspects[pictureKey];
    // only symbols share a row; pictures of whole blocks, and wide pictures such as
    // the qubit array, get the full width
    const large =
      !COMPACT_TILE_TYPES.has(node.type) ||
      (aspect !== undefined && aspect < 0.6);
    // large blocks: same width for all, the height follows the picture
    const previewHeight = large
      ? ""
      : aspect && aspect > 2.2
        ? "h-64"
        : aspect && aspect > 1.4
          ? "h-48"
          : "h-28";
    return (
      <div
        key={node.label}
        data-tour={isTourBlock ? "palette-block" : undefined}
        className={`${large ? "col-span-full " : ""}${isTourBlock ? "ring-4 ring-blue-500 " : ""}palette-tile flex flex-col items-center gap-1 rounded-md border border-gray-200 bg-white p-1.5 cursor-grab active:cursor-grabbing hover:border-blue-400 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition select-none`}
        onDragStart={(event) => onDragStart(event, node)}
        onDoubleClick={() => placeNode(node)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            placeNode(node);
          }
        }}
        {...tileTouchHandlers(node)}
        draggable
        role="button"
        tabIndex={0}
        title={
          node.description && node.description !== name
            ? `${name}\n${node.description}`
            : name
        }
      >
        <div className={`palette-tile-preview ${previewHeight} w-full flex items-center justify-center overflow-hidden`}>
          {src ? (
            <img
              src={src}
              alt=""
              draggable={false}
              onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (naturalWidth) setAspect(naturalHeight / naturalWidth);
              }}
              className={
                large
                  ? "w-full h-auto pointer-events-none"
                  : "max-h-full max-w-full object-contain pointer-events-none"
              }
            />
          ) : (
            nodePreview(node, { fitHeight: !large, onMeasure: setAspect })
          )}
        </div>
        <span className="w-full text-xs leading-tight text-gray-700 text-center line-clamp-2 break-words">
          {mainName}
        </span>
        {/* the technical term, so that beginners and experts can talk about the block */}
        {otherName && (
          <span className="w-full text-[11px] leading-tight text-gray-700 text-center">
            ({otherName})
          </span>
        )}
        {hint && (
          <span className="w-full text-[11px] leading-tight text-gray-500 text-center">
            {hint}
          </span>
        )}
      </div>
    );
  };

  const renderGrid = (nodes: Node[]) => (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2">
      {nodes.map(renderTile)}
    </div>
  );

  const renderNodes = (nodeGroup: any): React.ReactNode => {
    if (Array.isArray(nodeGroup)) {
      const visibleNodes = nodeGroup.filter(isNodeVisible);
      if (visibleNodes.length === 0) return null;
      return renderGrid(visibleNodes);
    }

    const entries = Object.entries(nodeGroup).filter(
      ([, subGroup]) => filterNodeGroup(subGroup).length > 0,
    );

    if (entries.length === 0) return null;

    return (
      <div className="space-y-3">
        {entries.map(([subSubCategory, subSubGroup]) => (
          <div key={subSubCategory}>
            <div className="mb-1 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
              {subSubCategory}
            </div>
            {renderNodes(subSubGroup)}
          </div>
        ))}
      </div>
    );
  };

  const onSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setSearchQuery("");
      return;
    }
    if (e.key === "Enter" && filteredNodes.length > 0) {
      // add the top result to the middle of the canvas
      if (placeNode(filteredNodes[0])) setSearchQuery("");
    }
  };

  return (
    <div className="palette-container h-[calc(100vh_-_60px)] w-full bg-gray-100 overflow-hidden">
      <aside
        ref={asideRef}
        className="flex flex-col w-full h-full overflow-y-auto px-3 pb-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
      >
        <div className="sticky top-0 z-10 -mx-3 mb-2 bg-gray-100 px-3 pt-3 pb-2">
          <div className="relative">
            <input
              type="search"
              placeholder="Search blocks…"
              aria-label="Search blocks"
              className="w-full px-3 py-2 pr-8 border border-gray-300 rounded-md bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={onSearchKeyDown}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded text-gray-500 hover:bg-gray-200"
                onClick={() => setSearchQuery("")}
              >
                ×
              </button>
            )}
          </div>
          <p className="mt-1 text-left text-[11px] text-gray-500">
            Drag a block onto the canvas, or double-click, tap or press Enter
            to add it.
          </p>
        </div>

        {searchQuery && !tourView ? (
          <div className="mb-4">
            {filteredNodes.length > 0 ? (
              <>
                <div className="mb-2 text-left text-xs text-gray-500">
                  {filteredNodes.length} result
                  {filteredNodes.length === 1 ? "" : "s"} – Enter adds the
                  first one
                </div>
                {renderGrid(filteredNodes)}
              </>
            ) : (
              <p className="text-sm text-gray-500 text-center py-2">
                No blocks found.
              </p>
            )}
          </div>
        ) : (
          <nav className="space-y-1">
            {!tourView && starterNodes.length > 0 && (
              <section
                className={`rounded-md ${starterOpen ? "bg-white shadow-sm" : ""}`}
              >
                <button
                  className={`w-full flex items-center gap-2 rounded-md px-2 py-2 text-left font-semibold text-sm ${
                    starterOpen
                      ? "text-blue-700"
                      : "text-gray-800 hover:bg-gray-200"
                  }`}
                  onClick={() => setStarterOpen((open) => !open)}
                  aria-expanded={starterOpen}
                >
                  <Sparkles className="w-6 h-5 shrink-0" aria-hidden />
                  <span className="flex-1 min-w-0 truncate">Start here</span>
                  {countBadge(starterNodes.length)}
                  <span
                    className={`shrink-0 text-gray-500 text-xs transition-transform ${starterOpen ? "rotate-90" : ""}`}
                    aria-hidden
                  >
                    ▶
                  </span>
                </button>
                {starterOpen && (
                  <div className="px-2 pb-3">
                    <p className="mb-2 text-left text-xs text-gray-500">
                      The most important blocks for your first circuits.
                    </p>
                    {starterGuide}
                    {renderGrid(starterNodes)}
                  </div>
                )}
              </section>
            )}
            {Object.entries(categories).map(
              ([category, { content, description }]) => {
                const visibleNodes = filterNodeGroup(content);
                const shownDescription =
                  category === consts.dataTypes || category === consts.operator
                    ? description[completionGuaranteed ? 1 : 0]
                    : description;
                if (visibleNodes.length === 0) return null;
                // data types of a domain profile are stored as "dataTypes"
                const categoryName =
                  category === DATA_TYPES_CATEGORY
                    ? consts.dataTypes
                    : category;
                const isOpen = tourView
                  ? categoryName === tourView.category
                  : activeCategory === category;

                return (
                  <section
                    key={category}
                    className={`rounded-md ${isOpen ? "bg-white shadow-sm" : ""}`}
                  >
                    <button
                      className={`w-full flex items-center gap-2 rounded-md px-2 py-2 text-left font-semibold text-sm ${
                        isOpen
                          ? "text-blue-700"
                          : "text-gray-800 hover:bg-gray-200"
                      }`}
                      onClick={() => toggleCategory(category)}
                      aria-expanded={isOpen}
                      title={
                        typeof shownDescription === "string"
                          ? shownDescription
                          : undefined
                      }
                    >
                      {categoryIcons[categoryName] ? (
                        <img
                          src={categoryIcons[categoryName]}
                          alt=""
                          className="palette-category-icon w-6 h-6 object-contain shrink-0"
                        />
                      ) : (
                        <span className="w-6 h-6 shrink-0" />
                      )}
                      <span className="flex-1 min-w-0 truncate">
                        {categoryName}
                      </span>
                      {countBadge(visibleNodes.length)}
                      <span
                        className={`shrink-0 text-gray-500 text-xs transition-transform ${isOpen ? "rotate-90" : ""}`}
                        aria-hidden
                      >
                        ▶
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-2 pb-3">
                        {description && (
                          <p className="mb-2 text-left text-xs text-gray-500">
                            {shownDescription}
                          </p>
                        )}
                        {Array.isArray(content) ? (
                          renderNodes(content)
                        ) : (
                          <div className="space-y-1">
                            {Object.entries(content)
                              .filter(
                                ([, subGroup]) =>
                                  filterNodeGroup(subGroup).length > 0,
                              )
                              .map(([subcategory, subGroup]) => {
                                const key = `${category}-${subcategory}`;
                                const subOpen = tourView
                                  ? (tourView.subcategory ?? subcategory) ===
                                    subcategory
                                  : activeSubcategories.has(key);
                                return (
                                  <div
                                    key={subcategory}
                                    data-tour={
                                      subcategory === "User Templates"
                                        ? "palette-user-templates"
                                        : undefined
                                    }
                                  >
                                    <button
                                      className="w-full flex items-center gap-2 rounded px-1 py-1.5 text-left text-sm font-medium text-gray-700 hover:bg-gray-100"
                                      onClick={() => toggleSubcategory(key)}
                                      aria-expanded={subOpen}
                                    >
                                      <span
                                        className={`shrink-0 text-gray-400 text-[10px] transition-transform ${subOpen ? "rotate-90" : ""}`}
                                        aria-hidden
                                      >
                                        ▶
                                      </span>
                                      <span className="flex-1 min-w-0 truncate">
                                        {subcategory}
                                      </span>
                                      {countBadge(
                                        filterNodeGroup(subGroup).length,
                                      )}
                                    </button>
                                    {subOpen && (
                                      <div className="mt-1 mb-2">
                                        {renderNodes(subGroup)}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              },
            )}
          </nav>
        )}
      </aside>

      {touchGhost && (
        <div
          className="pointer-events-none fixed z-[1000] flex h-20 w-20 items-center justify-center rounded-md border-2 border-blue-400 bg-white/90 p-1 shadow-lg"
          style={{
            left: touchGhost.x,
            top: touchGhost.y,
            transform: "translate(-50%, -50%)",
          }}
        >
          {iconSrc(touchGhost.node) ? (
            <img
              src={iconSrc(touchGhost.node)}
              alt=""
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            nodePreview(touchGhost.node, { fitHeight: true })
          )}
        </div>
      )}
    </div>
  );
};
