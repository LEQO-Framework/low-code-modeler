// Gate angles are stored in the unit picked on the gate (data.parameterType).
// The backend expects radians.
export type AngleUnit = "degree" | "radian";

// No stored unit means radians (QASM imports, older models).
export function angleUnit(data: { parameterType?: unknown }): AngleUnit {
  return data.parameterType === "degree" ? "degree" : "radian";
}

const PREFERRED_UNIT_KEY = "qonstruct-angle-unit";

/** Unit of newly added gates, picked in the configuration dialog. */
export function loadPreferredAngleUnit(): AngleUnit {
  try {
    return localStorage.getItem(PREFERRED_UNIT_KEY) === "radian"
      ? "radian"
      : "degree";
  } catch {
    return "degree";
  }
}

export function savePreferredAngleUnit(unit: AngleUnit) {
  try {
    localStorage.setItem(PREFERRED_UNIT_KEY, unit);
  } catch {
    // storage not available: the choice only lasts for this session
  }
}

export function evaluateAngle(text: unknown): number | null {
  const expr = String(text ?? "")
    .trim()
    .replace(/π|\bpi\b/gi, `(${Math.PI})`);
  if (!expr || !/^[\d\s.+\-*/()eE]+$/.test(expr)) return null;
  try {
    const value = Number(Function(`"use strict"; return (${expr});`)());
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function gateAngleInRadians(data: {
  parameter?: unknown;
  parameterType?: unknown;
}): number {
  const value = evaluateAngle(data.parameter);
  if (value === null) {
    throw new Error(`Invalid gate parameter "${data.parameter ?? ""}"`);
  }
  return angleUnit(data) === "degree" ? (value * Math.PI) / 180 : value;
}

export function convertAngleText(
  text: unknown,
  from: AngleUnit,
  to: AngleUnit,
): string {
  const value = evaluateAngle(text);
  if (value === null || from === to) return String(text ?? "");
  if (to === "radian") return radiansText(value / 180);
  // drop float noise like 90.00000000000001
  return String(Number(((value * 180) / Math.PI).toPrecision(12)));
}

// "3*pi/4" for simple fractions of pi. Otherwise not rounded, so switching
// back and forth does not drift.
function radiansText(fraction: number): string {
  if (fraction === 0) return "0";
  for (let denominator = 1; denominator <= 12; denominator++) {
    const numerator = Math.round(fraction * denominator);
    if (Math.abs(fraction * denominator - numerator) < 1e-9) {
      const sign = numerator < 0 ? "-" : "";
      const factor = Math.abs(numerator) === 1 ? "" : `${Math.abs(numerator)}*`;
      return `${sign}${factor}pi${denominator === 1 ? "" : `/${denominator}`}`;
    }
  }
  return String(fraction * Math.PI);
}
