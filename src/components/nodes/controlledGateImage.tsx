import { controlValues } from "@/lib/controlValue";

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

// an open dot keeps the rim of the black dot
const RIM = 0.13;

const percent = (value: number) => `${value * 100}%`;

/**
 * Circuit symbol of a controlled gate. The pictures show controls on 1, a control on 0
 * gets an open dot.
 */
export const ControlledGateImage = ({
  data,
  src,
  alt,
  className,
}: {
  data: { label?: unknown; controlValue?: unknown };
  src: string;
  alt: string;
  className?: string;
}) => {
  const marks = DOTS[src];

  return (
    <div className={`relative ${className ?? ""}`}>
      <img src={src} alt={alt} className="w-full h-auto" />
      {controlValues(data).map((value, i) => {
        const box = marks?.boxes[i];
        if (value !== "0" || !box) return null;
        const [left, top, width, height] = box;
        return (
          <span
            key={i}
            className="absolute bg-blue-100 rounded-full"
            style={{
              left: percent((left + RIM * width) / marks.width),
              top: percent((top + RIM * height) / marks.height),
              width: percent(((1 - 2 * RIM) * width) / marks.width),
              height: percent(((1 - 2 * RIM) * height) / marks.height),
            }}
          />
        );
      })}
    </div>
  );
};
