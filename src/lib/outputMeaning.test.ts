import { expect, test } from "vitest";
import { categories } from "@/components/panels/categories";
import { beginnerName } from "./explorer";
import { outputMeaning } from "./outputMeaning";

const paletteBlocks = (
  content: unknown = Object.values(categories).map((c) => c.content),
): { label: string; type: string }[] =>
  Array.isArray(content) && content[0]?.label
    ? content
    : Object.values(content as object).flatMap((entry) => paletteBlocks(entry));

/** These blocks have no output box. */
const WITHOUT_OUTPUT_BOX = [
  "Splitter",
  "Merger",
  "QFT",
  "Inverse QFT",
  "Ancilla",
  "If-Then-Else",
  "Repeat",
];

const blocks = paletteBlocks().filter(
  ({ label, type }) =>
    beginnerName(label) &&
    type !== "Templates" &&
    !WITHOUT_OUTPUT_BOX.includes(label),
);

test.each(blocks.map(({ label, type }) => [label, type]))(
  "%s explains its output in at most two lines",
  (label, type) => {
    const text = outputMeaning({ type, data: { label } }, "quantum");
    expect(text).toBeTruthy();
    expect(text!.length).toBeLessThanOrEqual(52);
  },
);

test("the text follows the settings of the block", () => {
  const text = (data: object, port = "quantum") =>
    outputMeaning({ type: "x", data }, port);
  expect(
    text({ label: "Prepare State", quantumStateName: "Uniform Superposition" }),
  ).toBe("A list of elements, all equally likely");
  expect(text({ label: "Prepare State" })).toContain("read the same");
  expect(
    text({ label: "Encode Value", encodingType: "Angle Encoding" }),
  ).toContain("angle");
  expect(
    text({ label: "Quantum Min & Max Operator", operator: "max" }),
  ).toContain("largest");
  expect(text({ label: "Measurement" }, "classical")).not.toBe(
    text({ label: "Measurement" }),
  );
});

test("gates and data types have no text", () => {
  for (const label of ["H", "Array", "toString"]) {
    expect(outputMeaning({ type: "x", data: { label } }, "classical")).toBe(
      null,
    );
  }
});
