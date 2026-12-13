import { Node } from "reactflow";

// Geometry of the control flow blocks (repeat, if/else), shared by the node components
// (components/nodes/controlFlowShapes.tsx) and the store, which keeps the blocks inside
// an if/else block in their area and grows the areas to fit them.

export const DIAMOND_WIDTH = 300;
export const HEADER_HEIGHT = 48;
export const BAND_HEIGHT = HEADER_HEIGHT;
/** space between the blocks inside an area and the area's border */
const AREA_PADDING = 30;
const MIN_AREA_HEIGHT = 380;
const MIN_BODY_WIDTH = 700;

/**
 * Vertical offsets (from the diamond centre) of the handles on one side of a
 * diamond: classical handles above the centre, quantum handles below it.
 */
export const handleOffsets = (classical: number, quantum: number) => ({
  classical: Array.from(
    { length: classical },
    (_, i) => -30 - (classical - 1 - i) * 40,
  ),
  quantum: Array.from({ length: quantum }, (_, i) => 30 + i * 40),
});

/** Height of a diamond that leaves room for the given number of handles per side. */
export const diamondHeight = (classical: number, quantum: number) =>
  Math.max(340, 2 * (30 + Math.max(classical, quantum) * 40) + 140);

/** Horizontal distance from the diamond's tip to its edge at vertical offset dy. */
export const edgeInset = (dy: number, height: number) =>
  ((DIAMOND_WIDTH / 2) * Math.abs(dy)) / (height / 2);

export type IfElseArea = "then" | "else";

/** Top of the first lane handle of an area, relative to the area's top. */
export const LANE_HANDLE_OFFSET = 40;
const LANE_HANDLE_SPACING = 30;

/**
 * Layout of an if/else block: header, Then area, Else band, Else area from top to
 * bottom; the "If" and "End if" diamonds sit on the Else band, left and right of the
 * body that holds the blocks of both areas.
 */
export const ifElseLayout = (data: any) => {
  const classical = Number(data?.numberClassicalInputs) || 1;
  const quantum = Number(data?.numberQuantumInputs) || 1;
  const diamondH = diamondHeight(classical, quantum);
  // each area has to hold its lane handles and half of a diamond
  const minArea = Math.max(
    MIN_AREA_HEIGHT,
    LANE_HANDLE_OFFSET + (classical + quantum) * LANE_HANDLE_SPACING + 40,
    diamondH / 2 + 20,
  );
  const thenHeight = Math.max(minArea, Number(data?.thenHeight) || 0);
  const elseHeight = Math.max(minArea, Number(data?.elseHeight) || 0);
  const bodyWidth = Math.max(MIN_BODY_WIDTH, Number(data?.bodyWidth) || 0);
  const bandTop = HEADER_HEIGHT + thenHeight;
  const elseTop = bandTop + BAND_HEIGHT;
  return {
    classical,
    quantum,
    diamondH,
    minArea,
    thenHeight,
    elseHeight,
    bodyWidth,
    bandTop,
    elseTop,
    /** vertical centre of the Else band, where the diamonds sit */
    centerY: bandTop + BAND_HEIGHT / 2,
    height: elseTop + elseHeight,
    width: 2 * DIAMOND_WIDTH + bodyWidth,
  };
};

/** y of the i-th lane handle of an area, relative to the top of the block. */
export const laneHandleTop = (
  layout: ReturnType<typeof ifElseLayout>,
  area: IfElseArea,
  i: number,
) =>
  (area === "then" ? HEADER_HEIGHT : layout.elseTop) +
  LANE_HANDLE_OFFSET +
  i * LANE_HANDLE_SPACING;

/** The area a block inside an if/else block belongs to. */
export const ifElseAreaOf = (block: Node, child: Node): IfElseArea => {
  if (child.data?.ifElseArea === "then" || child.data?.ifElseArea === "else")
    return child.data.ifElseArea;
  const layout = ifElseLayout(block.data);
  const centerY = child.position.y + (child.height ?? 0) / 2;
  return centerY < layout.centerY ? "then" : "else";
};

/**
 * Keeps the blocks inside each if/else block in their area and sizes the areas to fit
 * them: a block cannot leave its area (to the left, the top, or into the other area);
 * moving it further right or down grows its area instead, and the Else area moves down
 * with the Then area. Returns the input array if nothing changes.
 */
export const layoutIfElseBlocks = (nodes: Node[]): Node[] => {
  const blocks = nodes.filter((n) => n.type === "ifElseNode");
  if (blocks.length === 0) return nodes;

  const replaced = new Map<string, Node>();
  for (const block of blocks) {
    const children = nodes.filter((n) => n.parentNode === block.id);
    const old = ifElseLayout(block.data);
    const minX = DIAMOND_WIDTH + AREA_PADDING;
    let right = 0;

    // Then area: below the header, grows downwards
    let thenBottom = 0;
    const placed = children.map((child) => {
      const area = ifElseAreaOf(block, child);
      return { child, area, x: child.position.x, y: child.position.y };
    });
    for (const p of placed.filter((p) => p.area === "then")) {
      p.x = Math.max(minX, p.x);
      p.y = Math.max(HEADER_HEIGHT + AREA_PADDING, p.y);
      thenBottom = Math.max(thenBottom, p.y + (p.child.height ?? 0));
    }
    const thenHeight = Math.max(
      old.minArea,
      thenBottom - HEADER_HEIGHT + AREA_PADDING,
    );
    // shift against the stored height, so that the Else blocks also move when the Then
    // area grew because the block got more ports
    const shift =
      thenHeight - (Number(block.data?.thenHeight) || old.thenHeight);
    const elseTop = HEADER_HEIGHT + thenHeight + BAND_HEIGHT;

    // Else area: moves with the Then area, below the band, grows downwards
    let elseBottom = 0;
    for (const p of placed.filter((p) => p.area === "else")) {
      p.x = Math.max(minX, p.x);
      p.y = Math.max(elseTop + AREA_PADDING, p.y + shift);
      elseBottom = Math.max(elseBottom, p.y + (p.child.height ?? 0));
    }
    const elseHeight = Math.max(
      old.minArea,
      elseBottom - elseTop + AREA_PADDING,
    );
    for (const p of placed) {
      right = Math.max(right, p.x + (p.child.width ?? 0));
    }
    const bodyWidth = Math.max(
      MIN_BODY_WIDTH,
      right - DIAMOND_WIDTH + AREA_PADDING,
    );

    for (const p of placed) {
      const { child } = p;
      if (
        p.x !== child.position.x ||
        p.y !== child.position.y ||
        child.data?.ifElseArea !== p.area ||
        child.extent === "parent" ||
        child.expandParent
      ) {
        replaced.set(child.id, {
          ...child,
          position: { x: p.x, y: p.y },
          // the store keeps the block in its area; React Flow must not stop it at the
          // current border of the if/else block, so that the area can grow
          extent: undefined,
          expandParent: false,
          data: { ...child.data, ifElseArea: p.area },
        });
      }
    }

    const sizes = { thenHeight, elseHeight, bodyWidth };
    if (
      sizes.thenHeight !== block.data?.thenHeight ||
      sizes.elseHeight !== block.data?.elseHeight ||
      sizes.bodyWidth !== block.data?.bodyWidth
    ) {
      replaced.set(block.id, {
        ...block,
        data: { ...block.data, ...sizes },
      });
    }
  }

  if (replaced.size === 0) return nodes;
  return nodes.map((n) => replaced.get(n.id) ?? n);
};
