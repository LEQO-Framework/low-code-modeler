import { expect, test } from "vitest";
import type { Node } from "reactflow";
import { GroverNode } from "@/constants";
import {
  collapseGroverSubprocess,
  expandGroverToSubprocess,
  readGroverSettings,
} from "./expandGrover";

test("opening and collapsing a Grover block keeps the next block clear of it", () => {
  const grover: Node = {
    id: "grover",
    type: GroverNode,
    position: { x: 100, y: 0 },
    data: { numQubits: 3, targetStates: "5", numIterations: "" },
  };
  const next: Node = { id: "next", position: { x: 600, y: 0 }, data: {} };

  const settings = readGroverSettings(grover.data);
  if (typeof settings === "string") throw new Error(settings);
  const opened = expandGroverToSubprocess(grover, [grover, next], [], settings);
  const group = opened.nodes.find((n) => n.id === opened.groupId)!;
  const right = group.position.x + (group.style!.width as number);
  expect(
    opened.nodes.find((n) => n.id === "next")!.position.x,
  ).toBeGreaterThanOrEqual(right);

  const closed = collapseGroverSubprocess(group, opened.nodes, opened.edges);
  expect(closed.nodes).toEqual([next, grover]);
  expect(closed.edges).toEqual([]);
});
