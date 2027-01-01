import type { SVGProps } from "react";
import { controlValues } from "@/lib/controlValue";
import { angleUnit, evaluateAngle } from "@/lib/gateAngles";
import { u_gate_parameters } from "@/constants";

type Axis = "X" | "Y" | "Z";

interface GateData {
  label?: unknown;
  parameter?: unknown;
  parameterType?: unknown;
}

const ROTATION_AXIS: Record<string, Axis> = {
  "RX(θ)": "X",
  "RY(θ)": "Y",
  "RZ(θ)": "Z",
  "CRX(θ)": "X",
  "CRY(θ)": "Y",
  "CRZ(θ)": "Z",
};

/** Phase shift of the gates without an angle field, in radians. */
const FIXED_PHASES: Record<string, number> = {
  Z: Math.PI,
  CZ: Math.PI,
  S: Math.PI / 2,
  SDG: -Math.PI / 2,
  T: Math.PI / 4,
  TDG: -Math.PI / 4,
};

export const hasFixedPhase = (label: unknown) =>
  Object.hasOwn(FIXED_PHASES, String(label));

export const degreesText = (angle: number | null) =>
  angle === null
    ? "?"
    : `${Number(((angle * 180) / Math.PI).toFixed(1))
        .toString()
        .replace("-", "−")}°`;

export const rotationAxis = (label: unknown): Axis | undefined =>
  ROTATION_AXIS[String(label)];

/** Angles of a gate in radians, null for an angle that is missing or invalid. */
export function gateAngles(data: GateData): (number | null)[] {
  if (hasFixedPhase(data.label)) return [FIXED_PHASES[String(data.label)]];
  const uAngles = u_gate_parameters[String(data.label)];
  if (uAngles) {
    // the angles of U gates are always in radians
    const values = String(data.parameter ?? "").split(",");
    return uAngles.map((_, i) => evaluateAngle(values[i]));
  }
  const value = evaluateAngle(data.parameter);
  if (value === null) return [null];
  return [angleUnit(data) === "degree" ? (value * Math.PI) / 180 : value];
}

/** Arrows of the rotation picture: only the one of the entered direction, both if there is none. */
export function rotationArrows(data: GateData): ("+" | "−")[] {
  const angle = gateAngles(data)[0];
  if (!angle) return ["+", "−"];
  return angle > 0 ? ["+"] : ["−"];
}

type Point = [number, number];

const pathOf = (points: Point[]) =>
  points
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join("");

/** Curved arrow through the points, with its head at the last one. */
const CurvedArrow = ({
  points,
  head = 7,
  color = "#0f2a3a",
}: {
  points: Point[];
  head?: number;
  color?: string;
}) => {
  const [x, y] = points[points.length - 1];
  const [px, py] = points[points.length - 3];
  const length = Math.hypot(x - px, y - py) || 1;
  const [dx, dy] = [(x - px) / length, (y - py) / length];
  const side = head * 0.55;
  return (
    <>
      <path d={pathOf(points)} fill="none" stroke={color} strokeWidth={2.5} />
      <path
        d={`M${x + dx * head * 0.7},${y + dy * head * 0.7} L${x - dx * head * 0.3 - dy * side},${y - dy * head * 0.3 + dx * side} L${x - dx * head * 0.3 + dy * side},${y - dy * head * 0.3 - dx * side} z`}
        fill={color}
      />
    </>
  );
};

const ORIGIN: Point = [42, 52];

// Direction of each axis on the screen (x points to the viewer) and the ellipse of a turn
// around it. "near" is the screen angle of the side closest to the viewer. Seen from the
// tip of the axis, a positive angle turns counterclockwise.
export const AXES: Record<
  Axis,
  {
    tip: Point;
    label: Point;
    rx: number;
    ry: number;
    tilt: number;
    near: number;
  }
> = {
  X: { tip: [-28, 32], label: [-19, 42], rx: 17, ry: 8, tilt: 41, near: 270 },
  Y: { tip: [44, 0], label: [52, -11], rx: 7, ry: 17, tilt: 0, near: 180 },
  Z: { tip: [0, -44], label: [-11, -39], rx: 17, ry: 7, tilt: 0, near: 90 },
};

/** Part of the ellipse on the side of the viewer, in the direction of the sign. */
export function turn(axis: Axis, sign: "+" | "−"): Point[] {
  const { tip, rx, ry, tilt, near } = AXES[axis];
  const offset = sign === "+" ? 0.72 : 0.4;
  const center: Point = [
    ORIGIN[0] + tip[0] * offset,
    ORIGIN[1] + tip[1] * offset,
  ];
  const rotation = (tilt * Math.PI) / 180;
  return Array.from({ length: 25 }, (_, i) => {
    // the y-axis of the screen points down, so counterclockwise is a falling angle
    const step = (i / 24) * 200 - 100;
    const t = ((near + (sign === "+" ? -step : step)) * Math.PI) / 180;
    const [x, y] = [rx * Math.cos(t), ry * Math.sin(t)];
    return [
      center[0] + x * Math.cos(rotation) - y * Math.sin(rotation),
      center[1] + x * Math.sin(rotation) + y * Math.cos(rotation),
    ];
  });
}

const SIGN_POSITION: Record<Axis, Record<"+" | "−", Point>> = {
  X: { "+": [-37, 12], "−": [14, 27] },
  Y: { "+": [21, 27], "−": [8, -21] },
  Z: { "+": [26, -38], "−": [-25, -20] },
};

/** Axes with an arrow for the direction in which the gate turns the qubit. */
export const RotationIcon = ({
  data,
  className,
}: {
  data: GateData;
  className?: string;
}) => {
  const axis = rotationAxis(data.label);
  if (!axis) return null;
  const arrows = rotationArrows(data);
  const at = ([x, y]: Point): Point => [ORIGIN[0] + x, ORIGIN[1] + y];
  const [labelX, labelY] = at(AXES[axis].label);

  return (
    <svg
      viewBox="0 0 100 96"
      className={className}
      role="img"
      aria-label={`Turn around the ${axis}-axis, direction ${arrows.join(" or ")}`}
      fontFamily="Arial, Helvetica, sans-serif"
      fontWeight={400}
      textAnchor="middle"
    >
      {(Object.keys(AXES) as Axis[]).map((name) => (
        <CurvedArrow
          key={name}
          color={name === axis ? "#000" : "#6b7280"}
          points={[0, 0.5, 1].map((f) =>
            at([AXES[name].tip[0] * f, AXES[name].tip[1] * f]),
          )}
        />
      ))}
      <text x={labelX} y={labelY} fontSize={14} dominantBaseline="middle">
        {axis}
      </text>
      <text x={82} y={92} fontSize={17} fontWeight={700}>
        R{axis}
      </text>
      {arrows.map((sign) => {
        const [x, y] = at(SIGN_POSITION[axis][sign]);
        return (
          <g key={sign} data-direction={sign}>
            <CurvedArrow points={turn(axis, sign)} color="#1d4ed8" />
            <text
              x={x}
              y={y}
              fontSize={16}
              fontWeight={700}
              fill="#1d4ed8"
              dominantBaseline="middle"
            >
              {sign}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

/** Dial for a phase: the hand starts on the right, a positive angle turns it counterclockwise. */
export const PhaseDial = ({
  x,
  y,
  r,
  angle,
}: {
  x: number;
  y: number;
  r: number;
  angle: number | null;
}) => {
  const value = angle ?? 0;
  // more than a full turn looks like the rest of it
  const shown = value % (2 * Math.PI);
  const on = (a: number, radius: number): Point => [
    x + radius * Math.cos(a),
    y - radius * Math.sin(a),
  ];
  const wedge = Array.from({ length: 33 }, (_, i) => on((shown * i) / 32, r));
  const [hx, hy] = on(shown, r);
  return (
    <g data-dial={shown.toFixed(3)}>
      <circle cx={x} cy={y} r={r} fill="#fff" />
      {shown !== 0 && (
        <path d={`${pathOf([[x, y], ...wedge])}z`} fill="#93c5fd" />
      )}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke="#0f2a3a"
        strokeWidth={1.5}
      />
      <line x1={x} y1={y} x2={hx} y2={hy} stroke="#1d4ed8" strokeWidth={2.5} />
      <circle cx={x} cy={y} r={1.6} fill="#1d4ed8" />
    </g>
  );
};

/** Column that is filled as high as a qubit starting as 0 is likely to be measured as 1. */
const ChanceBar = ({
  x,
  y,
  height,
  angle,
}: {
  x: number;
  y: number;
  height: number;
  angle: number | null;
}) => {
  const chance = Math.sin((angle ?? 0) / 2) ** 2;
  const width = 11;
  return (
    <g data-chance={chance.toFixed(3)}>
      <rect x={x} y={y} width={width} height={height} fill="#fff" />
      <rect
        x={x}
        y={y + height * (1 - chance)}
        width={width}
        height={height * chance}
        fill="#93c5fd"
      />
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="none"
        stroke="#0f2a3a"
        strokeWidth={1.5}
      />
      <text x={x + width + 5} y={y + 7} fontSize={8}>
        1
      </text>
      <text x={x + width + 5} y={y + height} fontSize={8}>
        0
      </text>
    </g>
  );
};

const NumberBox = ({ x, y, text }: { x: number; y: number; text: string }) => (
  <>
    <rect
      x={x}
      y={y}
      width={15}
      height={19}
      fill="none"
      stroke="#0f2a3a"
      strokeWidth={1.5}
    />
    <text x={x + 7.5} y={y + 14.5} fontSize={14}>
      {text}
    </text>
  </>
);

const Arrow = ({ x, y, length }: { x: number; y: number; length: number }) => (
  <>
    <line
      x1={x}
      y1={y}
      x2={x + length - 4}
      y2={y}
      stroke="#000"
      strokeWidth={1.5}
    />
    <path d={`M${x + length},${y} l-5,-3 v6 z`} fill="#000" />
  </>
);

/** 0 stays 0, and 1 gets the phase shown by the dial. */
const PhaseRows = ({ data }: { data: GateData }) => {
  const isZ = data.label === "Z" || data.label === "CZ";
  const angle = gateAngles(data)[0];
  return (
    <>
      <NumberBox x={8} y={20} text="0" />
      <Arrow x={29} y={29.5} length={18} />
      <NumberBox x={53} y={20} text="0" />
      <line x1={4} y1={46} x2={96} y2={46} stroke="#000" strokeWidth={1} />
      <NumberBox x={8} y={54} text="1" />
      <Arrow x={isZ ? 27 : 29} y={63.5} length={isZ ? 14 : 18} />
      <NumberBox x={53} y={54} text="1" />
      {isZ && (
        <line
          x1={45}
          y1={63.5}
          x2={50}
          y2={63.5}
          stroke="#000"
          strokeWidth={1.5}
        />
      )}
      <PhaseDial x={84} y={63.5} r={10.5} angle={angle} />
      {hasFixedPhase(data.label) && (
        <text x={83} y={85} fontSize={10}>
          {degreesText(angle)}
        </text>
      )}
    </>
  );
};

/** The rows without a title, for the box in the pictures of CZ and CP. */
export const ControlledPhaseIcon = ({
  data,
  className,
}: {
  data: GateData;
  className?: string;
}) => (
  <svg
    viewBox="0 13 100 76"
    className={className}
    role="img"
    aria-label={`Phase shift by ${degreesText(gateAngles(data)[0])}`}
    fontFamily="Arial, Helvetica, sans-serif"
    fontWeight={400}
    textAnchor="middle"
  >
    <PhaseRows data={data} />
  </svg>
);

interface GateCases {
  /** Written above the arrows. */
  name: string;
  /** What 0 and 1 become. A result of two characters is a sign or factor and a number. */
  results: [string, string];
  /** Shows the phase of the 1 on a dial. */
  dial?: boolean;
}

const X_CASES: GateCases = { name: "X", results: ["1", "0"] };
const Y_CASES: GateCases = { name: "Y", results: ["i1", "−i0"] };
const Z_CASES: GateCases = { name: "Z", results: ["0", "−1"], dial: true };
const H_CASES: GateCases = { name: "H", results: ["0+1", "0−1"] };
const phaseCases = (name: string): GateCases => ({
  name,
  results: ["0", "1"],
  dial: true,
});

/** Gates that are explained by what they do to 0 and to 1. */
const CASES: Record<string, GateCases> = {
  I: { name: "I", results: ["0", "1"] },
  X: X_CASES,
  Y: Y_CASES,
  Z: Z_CASES,
  H: H_CASES,
  S: phaseCases("S"),
  SDG: phaseCases("S†"),
  T: phaseCases("T"),
  TDG: phaseCases("T†"),
  "P(λ)": phaseCases("P(λ)"),
  "U1(λ)": phaseCases("U1(λ)"),
  // the action on the target
  CNOT: X_CASES,
  Toffoli: X_CASES,
  CY: Y_CASES,
  CZ: Z_CASES,
  CH: H_CASES,
  "CP(λ)": phaseCases("P(λ)"),
};

const BOX = 15;
const GAP = 5;
const ARROW = 22;
const DIAL = 9.5;

/** The two cases below each other, centered around the short line between them. */
const CaseRows = ({
  data,
  middle,
  distance,
}: {
  data: GateData;
  middle: number;
  /** From the line to the center of a row. */
  distance: number;
}) => {
  const { name, results, dial } = CASES[String(data.label)];
  const angle = dial ? gateAngles(data)[0] : null;
  const isMix = results[0].length === 3;
  const factor = isMix ? 0 : Math.max(...results.map((r) => r.length - 1)) * 5;
  const result = isMix ? 42 : factor + BOX;
  const width =
    BOX + GAP + ARROW + GAP + result + (dial ? GAP - 1 + 2 * DIAL : 0);
  const left = 50 - width / 2;
  const arrowX = left + BOX + GAP;
  const resultX = arrowX + ARROW + GAP;

  return (
    <>
      {results.map((text, i) => {
        const y = middle + (i ? distance : -distance);
        const top = y - 9.5;
        return (
          <g key={i}>
            <NumberBox x={left} y={top} text={String(i)} />
            <text
              x={arrowX + ARROW / 2 - 1}
              y={y - 4}
              fontSize={name.length > 2 ? 8.5 : 12}
            >
              {name}
            </text>
            <Arrow x={arrowX} y={y} length={ARROW} />
            {isMix ? (
              <>
                <rect
                  x={resultX}
                  y={top - 2}
                  width={42}
                  height={23}
                  fill="none"
                  stroke="#0f2a3a"
                  strokeWidth={1.5}
                />
                <NumberBox x={resultX + 2.5} y={top} text={text[0]} />
                <text x={resultX + 21} y={y + 4} fontSize={11}>
                  {text[1]}
                </text>
                <NumberBox x={resultX + 24.5} y={top} text={text[2]} />
              </>
            ) : (
              <>
                <text
                  x={resultX + factor - 1.5}
                  y={y + 4.5}
                  fontSize={12}
                  textAnchor="end"
                >
                  {text.slice(0, -1)}
                </text>
                <NumberBox x={resultX + factor} y={top} text={text.slice(-1)} />
              </>
            )}
          </g>
        );
      })}
      <line
        x1={22}
        y1={middle}
        x2={78}
        y2={middle}
        stroke="#000"
        strokeWidth={1.2}
      />
      {isMix &&
        // both cases give 0 and 1 equally often
        [middle - distance - 15, middle + distance + 22].map((y) => (
          <text key={y} x={resultX + 21} y={y} fontSize={9}>
            50:50
          </text>
        ))}
      {dial && (
        <PhaseDial
          x={50 + width / 2 - DIAL}
          y={middle + distance}
          r={DIAL}
          angle={angle}
        />
      )}
      {hasFixedPhase(data.label) && (
        <text x={50 + width / 2 - DIAL} y={middle + distance + 19} fontSize={9}>
          {degreesText(angle)}
        </text>
      )}
    </>
  );
};

/** The two cases for the box in the pictures of controlled gates. */
export const ControlledCasesIcon = ({
  data,
  className,
}: {
  data: GateData;
  className?: string;
}) => (
  <svg
    viewBox="0 0 100 100"
    className={className}
    role="img"
    aria-label={`What ${CASES[String(data.label)].name} does to 0 and 1`}
    fontFamily="Arial, Helvetica, sans-serif"
    fontWeight={400}
    textAnchor="middle"
  >
    <CaseRows data={data} middle={50} distance={21} />
  </svg>
);

/** What a controlled gate does to its target, in two lines next to the arrow. */
const CONTROLLED_ACTIONS: Record<string, [string, string]> = {
  CNOT: ["only bottom", "flips"],
  CY: ["only bottom", "gets Y"],
  CZ: ["only bottom", "gets Z"],
  CH: ["only bottom", "gets H"],
  CU: ["only bottom", "gets U"],
  "CP(λ)": ["only bottom", "gets P(λ)"],
  "CRX(θ)": ["only bottom", "turns"],
  "CRY(θ)": ["only bottom", "turns"],
  "CRZ(θ)": ["only bottom", "turns"],
  Toffoli: ["only bottom", "flips"],
  CSWAP: ["only lower", "two swap"],
};

export const hasControlledGateIcon = (label: unknown) =>
  Object.hasOwn(CONTROLLED_ACTIONS, String(label));

const BLUE = "#1d4ed8";
const GRAY = "#4b5563";

/** Value of a control. The one the gate acts on stands out, the other one is gray. */
const ControlBox = ({
  x,
  y,
  value,
  isActive,
}: {
  x: number;
  y: number;
  value: string;
  isActive: boolean;
}) => (
  <>
    <rect
      x={x}
      y={y}
      width={22}
      height={28}
      fill={isActive ? "#fff" : "none"}
      stroke={isActive ? "#0f2a3a" : "#6b7280"}
      strokeWidth={isActive ? 2 : 1.5}
    />
    <text
      x={x + 11}
      y={y + 21.5}
      fontSize={21}
      fontWeight={isActive ? 700 : 400}
      fill={isActive ? "#000" : GRAY}
    >
      {value}
    </text>
  </>
);

/** Lines of text below each other, centered at x. */
const Lines = ({
  x,
  y,
  distance,
  lines,
  ...props
}: {
  x: number;
  y: number;
  distance: number;
  lines: string[];
} & SVGProps<SVGTextElement>) => (
  <>
    {lines.map((line, i) => (
      <text key={line} x={x} y={y + i * distance} {...props}>
        {line}
      </text>
    ))}
  </>
);

/** Left edge of the box of each control value: 0 is always on the left, 1 on the right. */
const VALUE_X = { "0": 4, "1": 54 };

/** Both values of a control at their fixed places, the one the gate acts on stands out. */
const ControlChoice = ({ y, active }: { y: number; active: string }) => (
  <>
    {(["0", "1"] as const).map((value) => (
      <ControlBox
        key={value}
        x={VALUE_X[value]}
        y={y}
        value={value}
        isActive={value === active}
      />
    ))}
    <text x={40} y={y + 18} fontSize={11}>
      or
    </text>
  </>
);

/** Arrow from the value of the control into the box with the action, centered at x. */
const ActionArrow = ({
  x,
  from,
  to,
}: {
  x: number;
  from: number;
  to: number;
}) => (
  <path
    d={`M${x - 2},${from} h4 V${to - 11} h5 l-7,11 l-7,-11 h5 z`}
    fill={BLUE}
  />
);

/** The two lower qubits change places. */
const SwapLines = ({ top, bottom }: { top: number; bottom: number }) => {
  const curve = (from: number, to: number) =>
    `M6,${from} C28,${from + (to - from) * 0.45} 46,${from + (to - from) * 0.75} 68,${to}`;
  return (
    <g fill="none" stroke="#000" strokeWidth={2}>
      <path d={curve(top, bottom)} />
      <path d={curve(bottom, top)} strokeDasharray="6 4" />
      <g fill="#000" stroke="none">
        <path d={`M75,${bottom + 3} l-10,1 l4,-8 z`} />
        <path d={`M75,${top - 3} l-10,-1 l4,8 z`} />
      </g>
    </g>
  );
};

/**
 * Picture of a controlled gate, read as a sentence: "If top is 1, only bottom flips". The
 * value the gate acts on has an arrow into the box with the action, for the other one
 * nothing happens. "only" tells that the control itself does not change. 0 is always on
 * the left and 1 on the right, so the side of the arrow alone tells the control value.
 */
export const ControlledGateIcon = ({
  data,
  className,
}: {
  data: GateData & { controlValue?: unknown };
  className?: string;
}) => {
  const label = String(data.label);
  const values = controlValues(data);
  const action = CONTROLLED_ACTIONS[label];
  const hasThreeQubits = label === "Toffoli" || label === "CSWAP";
  const height = hasThreeQubits ? 300 : 200;
  // the values are next to the ports of the controls
  const valueY = hasThreeQubits ? 53.5 : 31;
  // top of the box with the action, whose middle is next to the port of the target
  const boxY = label === "CSWAP" ? 139 : label === "Toffoli" ? 194 : 116;
  const boxHeight = label === "CSWAP" ? 105 : 78;
  // the arrow starts at the last control, the text is on the free side next to it
  const isOnLeft = values[values.length - 1] === "0";

  return (
    <svg
      viewBox={`0 0 80 ${height}`}
      width={80}
      height={height}
      className={className}
      role="img"
      aria-label={`${label} gate: ${
        values.length > 1
          ? `if top is ${values[0]} and middle is ${values[1]}`
          : `if top is ${values[0]}`
      }, ${action.join(" ")}, otherwise nothing happens`}
      fontFamily="Arial, Helvetica, sans-serif"
      fontWeight={400}
      textAnchor="middle"
      style={{ maxWidth: "none", overflow: "visible" }}
    >
      <text x={40} y={hasThreeQubits ? 14 : 9} fontSize={11}>
        {label}
      </text>
      <text x={40} y={valueY - 6} fontSize={13}>
        If top is
      </text>
      <ControlChoice y={valueY} active={values[0]} />
      {values.length > 1 ? (
        <>
          <text x={40} y={128} fontSize={12}>
            and middle is
          </text>
          <ControlChoice y={136} active={values[1]} />
          {/* below everything else, so that it does not seem to belong to one value */}
          <Lines
            x={40}
            y={286}
            distance={12}
            lines={["otherwise,", "nothing happens"]}
            fontSize={11}
            fill={GRAY}
          />
        </>
      ) : (
        <Lines
          x={isOnLeft ? 65 : 15}
          y={valueY + 39}
          distance={10}
          lines={["nothing", "happens"]}
          fontSize={10}
          fill={GRAY}
        />
      )}
      <ActionArrow
        x={isOnLeft ? 15 : 65}
        from={values.length > 1 ? 165 : valueY + 29}
        to={boxY - 1}
      />
      <Lines
        x={isOnLeft ? 55 : 25}
        y={boxY - 18}
        distance={12}
        lines={action}
        fontSize={11}
        fontWeight={700}
        fill={BLUE}
      />
      <rect
        x={1}
        y={boxY}
        width={78}
        height={boxHeight}
        fill="none"
        stroke="#000"
        strokeWidth={1.2}
      />
      {label === "CSWAP" ? (
        <SwapLines top={152} bottom={231} />
      ) : label === "CU" ? (
        <text x={40} y={boxY + 52} fontSize={36}>
          U
        </text>
      ) : (
        <svg x={2} y={boxY + 1} width={76} height={76}>
          {rotationAxis(label) ? (
            <RotationIcon data={data} />
          ) : (
            <ControlledCasesIcon data={data} />
          )}
        </svg>
      )}
    </svg>
  );
};

const HEIGHTS: Record<string, number> = {
  I: 100,
  X: 100,
  Y: 100,
  Z: 100,
  H: 100,
  S: 100,
  SDG: 100,
  T: 100,
  TDG: 100,
  "P(λ)": 78,
  "U1(λ)": 78,
  "U2(φ,λ)": 58,
  "U3(θ,φ,λ)": 37,
};

/**
 * The simple gates show what happens to 0 and to 1. U2 and U3 are drawn as the steps they
 * consist of: phase λ, change of the chances of 0 and 1 (50:50 for U2), phase φ.
 */
const PhaseIcon = ({ data }: { data: GateData }) => {
  const label = String(data.label);
  const angles = gateAngles(data);
  const height = HEIGHTS[label];

  let picture;
  const hasCases = Object.hasOwn(CASES, label);
  if (hasCases) {
    picture = (
      <CaseRows
        data={data}
        middle={height / 2}
        distance={height === 100 ? 21 : 19}
      />
    );
  } else {
    const isU2 = label === "U2(φ,λ)";
    const [theta, phi, lambda] = isU2 ? [Math.PI / 2, ...angles] : angles;
    const top = isU2 ? 18 : 15;
    const size = isU2 ? 24 : 21;
    const middle = top + size / 2;
    const r = size / 2 - 1.5;
    picture = (
      <>
        {isU2 ? (
          <g fontSize={10}>
            <text x={12} y={55}>
              λ
            </text>
            <text x={48} y={55} fontSize={9}>
              50:50
            </text>
            <text x={87} y={55}>
              φ
            </text>
          </g>
        ) : (
          <g fontSize={10}>
            <text x={3} y={middle + 3.5}>
              λ
            </text>
            <text x={40} y={middle + 3.5}>
              θ
            </text>
            <text x={77} y={middle + 3.5}>
              φ
            </text>
          </g>
        )}
        <PhaseDial x={isU2 ? 12 : 16.5} y={middle} r={r} angle={lambda} />
        <Arrow x={isU2 ? 27 : 26.5} y={middle} length={isU2 ? 12 : 8} />
        <ChanceBar x={isU2 ? 43 : 45} y={top} height={size} angle={theta} />
        <Arrow x={isU2 ? 63 : 64} y={middle} length={isU2 ? 10 : 8} />
        <PhaseDial x={isU2 ? 87 : 90} y={middle} r={r} angle={phi} />
      </>
    );
  }

  return (
    <svg
      viewBox={`0 0 100 ${height}`}
      width={100}
      height={height}
      role="img"
      aria-label={`${label} gate`}
      fontFamily="Arial, Helvetica, sans-serif"
      fontWeight={400}
      textAnchor="middle"
      style={{ maxWidth: "none" }}
    >
      {!hasCases && (
        <text x={50} y={12} fontSize={12} fontWeight={700}>
          {label}
        </text>
      )}
      {picture}
    </svg>
  );
};

export const hasBeginnerGateIcon = (label: unknown) =>
  Object.hasOwn(HEIGHTS, String(label)) ||
  ["RX(θ)", "RY(θ)", "RZ(θ)"].includes(String(label));

/** Picture of a one-qubit gate with angles at the explorer level. It follows the entered angles. */
export const BeginnerGateIcon = ({ data }: { data: GateData }) =>
  rotationAxis(data.label) ? (
    <RotationIcon data={data} className="w-[84px] h-[80px] max-w-none" />
  ) : (
    <PhaseIcon data={data} />
  );
