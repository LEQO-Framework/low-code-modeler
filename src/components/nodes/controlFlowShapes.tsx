import { CSSProperties, ReactNode } from "react";
import { DIAMOND_WIDTH, HEADER_HEIGHT } from "@/lib/controlFlowLayout";

export {
  BAND_HEIGHT,
  DIAMOND_WIDTH,
  diamondHeight,
  edgeInset,
  handleOffsets,
  HEADER_HEIGHT,
} from "@/lib/controlFlowLayout";

// Shared look of the control flow blocks (repeat, if/else): a frame with
// chamfered corners and a header band, plus diamond-shaped start and end
// elements on its left and right edge.

export const CF_COLORS = {
  header: "#cfcbf4",
  headerText: "#231f5c",
  frame: "#333333",
  diamondFill: "#edecfc",
  diamondStroke: "#4b44b5",
  label: "#3b3591",
  selected: "#3b82f6",
  areaText: "#4b44b5",
};

const CHAMFER = 24;
const FRAME_STROKE = 2;
const DIAMOND_STROKE = 3;

const chamfered = (c: number) =>
  `polygon(${c}px 0, calc(100% - ${c}px) 0, 100% ${c}px, 100% calc(100% - ${c}px), calc(100% - ${c}px) 100%, ${c}px 100%, 0 calc(100% - ${c}px), 0 ${c}px)`;
const diamond = "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)";

/** Frame with chamfered corners and a header band, filling its positioned parent. */
export const ChamferedFrame = ({
  title,
  strokeColor,
  glowColor,
  style,
}: {
  title: string;
  strokeColor: string;
  glowColor?: string | null;
  style?: CSSProperties;
}) => (
  <div
    style={{
      position: "absolute",
      pointerEvents: "none",
      filter: glowColor
        ? `drop-shadow(0 0 6px ${glowColor}) drop-shadow(0 0 2px ${glowColor})`
        : undefined,
      ...style,
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: strokeColor,
        clipPath: chamfered(CHAMFER),
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: FRAME_STROKE,
        backgroundColor: "white",
        clipPath: chamfered(CHAMFER - 1),
      }}
    >
      <div
        className="w-full flex items-center justify-center font-bold"
        style={{
          height: HEADER_HEIGHT,
          backgroundColor: CF_COLORS.header,
          color: CF_COLORS.headerText,
          borderBottom: `${FRAME_STROKE}px solid ${CF_COLORS.frame}`,
          fontSize: 22,
        }}
      >
        {title}
      </div>
    </div>
  </div>
);

/** Diamond centred on (cx, cy) of its positioned parent; children are centred in it. */
export const Diamond = ({
  cx,
  cy,
  height,
  children,
}: {
  cx: number | string;
  cy: number | string;
  height: number;
  children?: ReactNode;
}) => (
  <div
    style={{
      position: "absolute",
      left: cx,
      top: cy,
      width: DIAMOND_WIDTH,
      height,
      transform: "translate(-50%, -50%)",
      zIndex: 20,
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: CF_COLORS.diamondStroke,
        clipPath: diamond,
        pointerEvents: "none",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: DIAMOND_STROKE,
        backgroundColor: CF_COLORS.diamondFill,
        clipPath: diamond,
        pointerEvents: "none",
      }}
    />
    <div
      className="absolute inset-0 flex flex-col items-center justify-center text-center"
      style={{ color: CF_COLORS.label }}
    >
      {children}
    </div>
  </div>
);

export const DiamondTitle = ({ children }: { children: ReactNode }) => (
  <span
    className="font-bold leading-tight"
    style={{ color: CF_COLORS.headerText, fontSize: 22 }}
  >
    {children}
  </span>
);

/**
 * Backgrounds of the two areas of an if/else block: patterns instead of colours, so that
 * the areas stay distinguishable without relying on colour (Then: diagonal lines,
 * Else: a grid).
 */
export const AREA_PATTERNS = {
  // oxlint-disable-next-line unicorn/no-thenable -- style map keyed by if/else area, never awaited
  then: {
    backgroundColor: "#ffffff",
    backgroundImage:
      "repeating-linear-gradient(45deg, rgba(75, 68, 181, 0.10) 0, rgba(75, 68, 181, 0.10) 2px, transparent 2px, transparent 14px)",
  },
  else: {
    backgroundColor: "#ffffff",
    backgroundImage:
      "linear-gradient(rgba(75, 68, 181, 0.10) 2px, transparent 2px), linear-gradient(90deg, rgba(75, 68, 181, 0.10) 2px, transparent 2px)",
    backgroundSize: "16px 16px",
  },
};
