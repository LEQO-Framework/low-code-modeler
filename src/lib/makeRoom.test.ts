import { expect, test } from "vitest";
import type { Node } from "reactflow";
import { fitGroupsAround, GROUP_PADDING_BOTTOM, makeRoom } from "./makeRoom";

const node = (id: string, x: number, more: Partial<Node> = {}): Node => ({
  id,
  position: { x, y: 0 },
  data: {},
  ...more,
});
const xOf = (nodes: Node[], id: string) =>
  nodes.find((n) => n.id === id)!.position.x;
const widthOf = (nodes: Node[], id: string) =>
  nodes.find((n) => n.id === id)!.style?.width;

test("only the nodes right of the block move", () => {
  const nodes = [node("left", 0), node("block", 100), node("right", 200)];
  const result = makeRoom(nodes, nodes[1], 50);
  expect(result.map((n) => n.position.x)).toEqual([0, 100, 250]);
  // giving the room back restores the positions
  expect(makeRoom(result, nodes[1], -50)).toEqual(nodes);
  expect(makeRoom(nodes, nodes[1], 0)).toBe(nodes);
});

test("a block in nested groups widens them and moves what follows each", () => {
  const nodes = [
    node("outer", 100, { style: { width: 900 } }),
    node("inner", 50, { parentNode: "outer", width: 500 }),
    node("block", 20, { parentNode: "inner" }),
    node("nextInInner", 200, { parentNode: "inner" }),
    node("nextInOuter", 600, { parentNode: "outer" }),
    node("before", 0),
    node("after", 1100),
  ];
  const result = makeRoom(nodes, nodes[2], 80);
  expect(widthOf(result, "outer")).toBe(980);
  expect(widthOf(result, "inner")).toBe(580);
  expect(xOf(result, "nextInInner")).toBe(280);
  expect(xOf(result, "nextInOuter")).toBe(680);
  expect(xOf(result, "after")).toBe(1180);
  for (const id of ["outer", "inner", "block", "before"]) {
    expect(xOf(result, id)).toBe(xOf(nodes, id));
  }
});

test("a missing parent or a cycle of parents does not hang", () => {
  const orphan = node("block", 0, { parentNode: "gone" });
  expect(makeRoom([orphan], orphan, 10)).toEqual([orphan]);
  const a = node("a", 0, { parentNode: "b" });
  const b = node("b", 0, { parentNode: "a" });
  expect(makeRoom([a, b], a, 10)).toHaveLength(2);
});

test("groups grow until their content fits and push the next nodes", () => {
  const nodes = [
    node("outer", 0, { style: { width: 400, height: 300 } }),
    node("inner", 10, {
      parentNode: "outer",
      style: { width: 300, height: 200 },
    }),
    node("block", 100, { parentNode: "inner", width: 300, height: 400 }),
    node("after", 500),
  ];
  const result = fitGroupsAround(nodes, "inner");
  const inner = result.find((n) => n.id === "inner")!;
  const outer = result.find((n) => n.id === "outer")!;
  expect(inner.style).toEqual({
    width: 430,
    height: 400 + GROUP_PADDING_BOTTOM,
  });
  // the outer group encloses the inner one and stays clear of the next node
  expect(outer.width!).toBeGreaterThanOrEqual(10 + inner.width!);
  expect(outer.height!).toBeGreaterThanOrEqual(inner.height!);
  expect(xOf(result, "after")).toBeGreaterThanOrEqual(outer.width!);
});

test("groups that fit, are collapsed, empty or missing stay as they are", () => {
  const big = node("group", 0, { style: { width: 900, height: 900 } });
  const child = node("child", 0, { parentNode: "group" });
  expect(fitGroupsAround([big, child], "group")).toEqual([big, child]);
  const collapsed = node("group", 0, { width: 10, data: { collapsed: true } });
  for (const nodes of [[collapsed, child], [big], []]) {
    expect(fitGroupsAround(nodes, "group")).toBe(nodes);
  }
  expect(fitGroupsAround([child], undefined)).toEqual([child]);
});
