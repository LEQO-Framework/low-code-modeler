import { afterAll, describe, expect, it, vi } from "vitest";
import * as consts from "@/constants";
import { useStore } from "@/config/store";
import { DEFAULT_OPERATORS } from "@/lib/nodeSpecs";
import { categories } from "./categories";
import { nodePreviewHtml } from "./nodePreview";

vi.spyOn(console, "log").mockImplementation(() => undefined);
const initialLevel = useStore.getState().experienceLevel;
afterAll(() => useStore.setState({ experienceLevel: initialLevel }));

const blocksOf = (content: unknown): any[] =>
  Array.isArray(content)
    ? content
    : Object.values(content as object).flatMap(blocksOf);
const blocks = Object.values(categories)
  .flatMap(({ content }) => blocksOf(content))
  .filter(({ type }) => type !== consts.templates && type !== "ancillaNode");

const preview = (def: any, level: string) => {
  useStore.setState({ experienceLevel: level });
  return nodePreviewHtml(def, { name: def.label }, "degree") ?? "";
};
const gate = (label: string, controlValue?: string) => ({
  label,
  type: consts.GateNode,
  data: { label, controlValue },
});

describe.each(["explorer", "pioneer"])("previews for %s", (level) => {
  it.each(blocks.map((def) => [def.label, def]))("%s", (_, def) => {
    const html = preview(def, level);
    const before = useStore.getState();
    nodePreviewHtml(def, { name: def.label }, "degree");
    expect(html).toMatch(/^<div/);
    expect(html).toContain("border");
    // drawing a preview must not touch the model of the user
    expect(useStore.getState()).toBe(before);
  });
});

it("follows the experience level", () => {
  const def = gate("CNOT");
  expect(preview(def, "explorer")).toContain("only bottom");
  expect(preview(def, "pioneer")).toContain("CNOT.png");
});

it.each(Object.entries(DEFAULT_OPERATORS))(
  "%s starts with %s, in the palette too",
  (label, operator) => {
    const def = blocks.find((block) => block.label === label);
    const selected = preview(def, "pioneer").match(
      /<option value="([^"]*)" selected=""/,
    )?.[1];
    expect(selected?.replace("&lt;", "<")).toBe(operator);
  },
);

describe("the side of the arrow tells the control value", () => {
  /** Boxes with a control value from left to right, as [value, x, is active]. */
  const boxes = (html: string) =>
    [
      ...html.matchAll(
        /<rect x="(\d+)"[^>]*width="22"[^>]*><\/rect><text[^>]*font-weight="(\d+)"[^>]*>([01])</g,
      ),
    ].map(([, x, weight, value]) => [value, Number(x), weight === "700"]);
  const arrowX = (html: string) =>
    Number(html.match(/<path d="M(\d+),[\d.]+ h4 V/)?.[1]) + 2;

  it.each(["CNOT", "CY", "CZ", "CH", "CU", "CRX(θ)", "CSWAP"])(
    "%s",
    (label) => {
      const zero = preview(gate(label, "0"), "explorer");
      const one = preview(gate(label, "1"), "explorer");
      expect(boxes(zero)).toEqual([
        ["0", 4, true],
        ["1", 54, false],
      ]);
      expect(boxes(one)).toEqual([
        ["0", 4, false],
        ["1", 54, true],
      ]);
      expect([arrowX(zero), arrowX(one)]).toEqual([15, 65]);
    },
  );

  it("Toffoli, where the arrow starts at the second control", () => {
    const html = preview(gate("Toffoli", "01"), "explorer");
    expect(boxes(html).filter(([, , isActive]) => isActive)).toEqual([
      ["0", 4, true],
      ["1", 54, true],
    ]);
    expect(arrowX(html)).toBe(65);
  });
});
