import type { CSSProperties } from "react";
import { controlValues } from "@/lib/controlValue";
import {
  ControlledCasesIcon,
  RotationIcon,
  rotationAxis,
} from "./beginnerGateIcon";

interface Marks {
  width: number;
  height: number;
  /** Left, top, width and height of the mark of each control qubit in the picture. */
  boxes: [number, number, number, number][];
}

// position of the control dots in the pictures, in pixels
const DOTS: Record<string, Marks> = {
  "CNOT.png": { width: 95, height: 328, boxes: [[0, 0, 95, 95]] },
  "CY.png": { width: 198, height: 503, boxes: [[38, 1, 122, 120]] },
  "CZ.png": { width: 193, height: 503, boxes: [[36, 1, 122, 120]] },
  "CH.png": { width: 214, height: 503, boxes: [[46, 1, 122, 120]] },
  "CRX.png": { width: 312, height: 500, boxes: [[82, 2, 135, 135]] },
  "CRY.png": { width: 310, height: 500, boxes: [[81, 2, 135, 135]] },
  "CRZ.png": { width: 312, height: 499, boxes: [[82, 2, 135, 135]] },
  "CP.png": { width: 273, height: 500, boxes: [[62, 2, 135, 135]] },
  "CU.png": { width: 430, height: 669, boxes: [[122, 3, 186, 186]] },
  "CSWAP.png": { width: 317, height: 1120, boxes: [[0, 1, 317, 315]] },
  "Toffoli.png": {
    width: 70,
    height: 242,
    boxes: [
      [1, 0, 68, 68],
      [1, 86, 68, 68],
    ],
  },
};

// position of the "1" boxes in the pictures of the explorer level, in pixels
const NUMBERS: Record<string, Marks> = {
  "cnotBeginner.png": { width: 641, height: 1633, boxes: [[273, 359, 79, 98]] },
  "cyBeginner.png": { width: 641, height: 1633, boxes: [[274, 359, 79, 98]] },
  "czBeginner.png": { width: 641, height: 1633, boxes: [[273, 359, 79, 98]] },
  "chBeginner.png": { width: 632, height: 1671, boxes: [[260, 359, 79, 98]] },
  "crxBeginner.png": { width: 632, height: 1614, boxes: [[274, 358, 79, 98]] },
  "cryBeginner.png": { width: 649, height: 1616, boxes: [[253, 358, 79, 98]] },
  "crzBeginner.png": { width: 632, height: 1591, boxes: [[258, 358, 79, 98]] },
  "CU_beginner.png": { width: 632, height: 1632, boxes: [[264, 359, 79, 98]] },
  "cswapBeginner.png": {
    width: 818,
    height: 2176,
    boxes: [[328, 429, 79, 98]],
  },
  "toffoliBeginner.png": {
    width: 641,
    height: 2178,
    boxes: [
      [273, 427, 79, 98],
      [279, 1009, 79, 98],
    ],
  },
};

// left and top of the box with the action in the pictures of the explorer level, in pixels
const ACTION_BOX: Record<string, [number, number]> = {
  "crxBeginner.png": [0, 951],
  "cryBeginner.png": [0, 977],
  "crzBeginner.png": [0, 951],
  "cnotBeginner.png": [9, 993],
  "cyBeginner.png": [9, 993],
  "czBeginner.png": [9, 993],
  "chBeginner.png": [0, 1031],
  "toffoliBeginner.png": [9, 1538],
};
const ACTION_BOX_SIZE = { width: 632, height: 640 };

// width inside the border of the block
const GATE_WIDTH = 108;

const percent = (value: number) => `${value * 100}%`;

/**
 * Picture of a controlled gate. The pictures show controls on 1, a control on 0 gets an
 * open dot, or a "0" at the explorer level.
 */
export const ControlledGateImage = ({
  data,
  src,
  alt,
  title,
  className,
  style,
}: {
  data: {
    label?: unknown;
    controlValue?: unknown;
    parameter?: unknown;
    parameterType?: unknown;
  };
  src: string;
  alt: string;
  /** Replaces the name at the top of the picture. */
  title?: string;
  className?: string;
  style?: CSSProperties;
}) => {
  const marks = DOTS[src] ?? NUMBERS[src];
  const isDot = src in DOTS;
  // like a plain image, the picture must not make its centered parent wider than the gate
  const overflow =
    parseInt(String(style?.marginLeft ?? 0), 10) +
    parseInt(String(style?.width ?? 0), 10) -
    GATE_WIDTH;

  return (
    <div
      className={`relative ${className ?? ""}`}
      style={overflow > 0 ? { ...style, marginRight: -overflow } : style}
    >
      <img
        src={src}
        alt={alt}
        className={style?.height ? "w-full h-full" : "w-full h-auto"}
      />
      {title && (
        <span
          className="absolute inset-x-0 top-0 flex items-center justify-center bg-blue-100"
          style={{ height: "9%", fontSize: "10px", fontWeight: 400 }}
        >
          {title}
        </span>
      )}
      {src in ACTION_BOX && marks && (
        // follows the entered angle and looks like the gate without a control
        <span
          className="absolute flex items-center justify-center bg-blue-100 border border-solid border-black"
          style={{
            left: percent(ACTION_BOX[src][0] / marks.width),
            top: percent(ACTION_BOX[src][1] / marks.height),
            width: percent(ACTION_BOX_SIZE.width / marks.width),
            height: percent(ACTION_BOX_SIZE.height / marks.height),
          }}
        >
          {rotationAxis(data.label) ? (
            <RotationIcon data={data} className="w-[92%] h-[92%]" />
          ) : (
            <ControlledCasesIcon data={data} className="w-[97%] h-[97%]" />
          )}
        </span>
      )}
      {controlValues(data).map((value, i) => {
        const box = marks?.boxes[i];
        if (value !== "0" || !box) return null;
        const [left, top, width, height] = box;
        // an open dot keeps the rim of the black dot
        const rim = isDot ? 0.13 : 0;
        return (
          <span
            key={i}
            className={`absolute flex items-center justify-center bg-blue-100 text-black ${
              isDot ? "rounded-full" : "border border-solid border-black"
            }`}
            style={{
              left: percent((left + rim * width) / marks.width),
              top: percent((top + rim * height) / marks.height),
              width: percent(((1 - 2 * rim) * width) / marks.width),
              height: percent(((1 - 2 * rim) * height) / marks.height),
              fontSize: "8px",
              fontWeight: 400,
              lineHeight: 1,
            }}
          >
            {isDot ? null : "0"}
          </span>
        );
      })}
    </div>
  );
};
