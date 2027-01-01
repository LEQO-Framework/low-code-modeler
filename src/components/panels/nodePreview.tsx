import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReactFlowProvider, useStoreApi } from "reactflow";
import { nodesConfig } from "@/config/site";
import { withStaticState } from "@/config/staticState";
import { useStore } from "@/config/store";
import * as consts from "@/constants";
import { useMixedView } from "@/lib/mixedView";
import { createNodeData } from "@/lib/nodeData";
import { DEFAULT_OPERATORS } from "@/lib/nodeSpecs";
import { withPortTypes } from "@/lib/portTypes";

/**
 * Values that the blocks only set after they were added to the canvas. Effects do not
 * run in static markup.
 */
const INITIAL_VALUES: Record<string, Record<string, unknown>> = {
  bit: { value: "0" },
  boolean: { value: "true" },
  "Quantum Clustering": { clusteringAlgorithm: "k-means" },
  "Classical Clustering": { clusteringAlgorithm: "k-means" },
  // an example, without a matrix the block shows an error
  CU: { matrix: "[[0, 1], [1, 0]]" },
};

/** Ports warn if they are not inside of a canvas, which is intended here. */
const WithoutWarnings = ({ children }: { children: React.ReactNode }) => {
  useStoreApi().setState({ onError: undefined });
  return <>{children}</>;
};

/** Markup of a block as it looks right after it was added to the canvas. */
export function nodePreviewHtml(
  def: any,
  pluginData: any,
  angleUnit: string,
): string | undefined {
  const Block = nodesConfig.nodeTypes[def.type];
  if (!Block) return undefined;
  const node = withPortTypes({
    id: "preview",
    type: def.type,
    position: { x: 0, y: 0 },
    selected: false,
    data: {
      ...createNodeData(def, pluginData, angleUnit),
      ...(def.type === consts.GateNode && {
        // one angle per parameter of the U gates
        parameter: (consts.u_gate_parameters[def.label] ?? [""])
          .map(() => "0")
          .join(","),
      }),
      ...(DEFAULT_OPERATORS[def.label] && {
        operator: DEFAULT_OPERATORS[def.label],
      }),
      ...INITIAL_VALUES[def.label],
    },
  });
  // without the blocks of the user's model, they have no influence on the preview
  const state = {
    ...useStore.getState(),
    nodes: [node],
    edges: [],
    selectedNode: null,
  };
  return withStaticState(state, () =>
    renderToStaticMarkup(
      <ReactFlowProvider>
        <WithoutWarnings>
          <Block {...node} />
        </WithoutWarnings>
      </ReactFlowProvider>,
    ),
  );
}

/** Whether an element can be seen itself, unlike a container that only positions others. */
function isPainted(element: Element) {
  if (element.matches("img, svg, input, select, textarea, button")) return true;
  // the parts of a drawing are inside of its svg element
  if (element instanceof SVGElement) return false;
  const style = getComputedStyle(element);
  return (
    parseFloat(style.borderTopWidth) > 0 ||
    !/^(transparent|rgba\(.*, 0\))$/.test(style.backgroundColor)
  );
}

/** Space around a block, so that rounding never cuts off its border. */
const MARGIN = 3;

/** Area that is covered by the block, including its ports and other parts that stick out. */
function measure(content: HTMLElement) {
  const { transform } = content.style;
  content.style.transform = "none";
  const origin = content.getBoundingClientRect();
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const element of content.querySelectorAll("*")) {
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height || !isPainted(element)) continue;
    left = Math.min(left, box.left);
    top = Math.min(top, box.top);
    right = Math.max(right, box.right);
    bottom = Math.max(bottom, box.bottom);
  }
  content.style.transform = transform;
  if (right <= left) return null;
  return {
    x: left - origin.left - MARGIN,
    y: top - origin.top - MARGIN,
    width: right - left + 2 * MARGIN,
    height: bottom - top + 2 * MARGIN,
  };
}

type Area = NonNullable<ReturnType<typeof measure>>;

/**
 * Picture of a block for the palette. It is the block itself, as static markup without
 * any behavior and scaled down, so it always looks like the block on the canvas.
 */
export const NodePreview = ({
  def,
  pluginData,
  angleUnit,
  fallback,
  fitHeight = false,
  onMeasure,
}: {
  def: any;
  pluginData?: any;
  angleUnit: string;
  /** Shown for blocks that cannot be drawn. */
  fallback: string;
  /** Fits the block into the height of its parent instead of using the full width. */
  fitHeight?: boolean;
  /** Called with height / width of the block. */
  onMeasure?: (aspect: number) => void;
}) => {
  const experienceLevel = useStore((state) => state.experienceLevel);
  const mixedView = useMixedView();
  const html = useMemo(
    () => nodePreviewHtml(def, pluginData, angleUnit),
    // the blocks read the level and the mixed view themselves
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [def, angleUnit, experienceLevel, mixedView],
  );

  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [frame, setFrame] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = frameRef.current;
    const content = contentRef.current;
    if (!element || !content) return;
    const update = () => {
      setFrame({ width: element.clientWidth, height: element.clientHeight });
      const next = measure(content);
      setArea(next);
      if (next) onMeasure?.(next.height / next.width);
    };
    update();
    // pictures inside of the block have no size until they are loaded
    content.addEventListener("load", update, true);
    const observer = new ResizeObserver(() =>
      setFrame({ width: element.clientWidth, height: element.clientHeight }),
    );
    observer.observe(element);
    return () => {
      content.removeEventListener("load", update, true);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html]);

  const scale = !area
    ? 0
    : fitHeight
      ? Math.min(frame.width / area.width, frame.height / area.height, 1)
      : frame.width / area.width;

  if (!html) {
    return (
      <span className="text-xs font-semibold text-gray-700">{fallback}</span>
    );
  }

  return (
    <div
      ref={frameRef}
      aria-hidden
      className="node-preview relative w-full overflow-hidden"
      style={{ height: fitHeight ? "100%" : area ? area.height * scale : 0 }}
    >
      <div
        ref={contentRef}
        className="absolute left-0 top-0 w-max origin-top-left"
        style={
          area
            ? {
                transform: `translate(${(frame.width - area.width * scale) / 2}px, ${
                  fitHeight ? (frame.height - area.height * scale) / 2 : 0
                }px) scale(${scale}) translate(${-area.x}px, ${-area.y}px)`,
              }
            : { visibility: "hidden" }
        }
        // the markup comes from our own components, React has escaped all texts
        dangerouslySetInnerHTML={{ __html: html }}
        // no focus, no input
        {...{ inert: "" }}
      />
    </div>
  );
};
