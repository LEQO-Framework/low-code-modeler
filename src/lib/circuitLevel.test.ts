import { expect, test } from "vitest";
import { VQENode } from "@/constants";
import { openBlock, restoreCompactModel } from "./circuitLevel";

test("opens a VQE block into its gates", () => {
  const node = { id: "vqe", type: VQENode, position: { x: 0, y: 0 }, data: {} };
  const qasm = `OPENQASM 3.1;
include "stdgates.inc";
qubit[2] leqo_reg;
/* Start node vqe */
@leqo.optimizer NELDER_MEAD
@leqo.observable "Z0Z1"
let vqe_reg = leqo_reg[{0, 1}];
ry(0.1) vqe_reg[0];
rz(0.2) vqe_reg[1];
cx vqe_reg[0], vqe_reg[1];
@leqo.output 0
let out_0 = vqe_reg;
/* End node vqe */`;
  const opened = openBlock(node, [node], [], qasm);
  if (typeof opened === "string") throw new Error(opened);
  const gates = opened.stepNodeIds.map(
    (id) => opened.nodes.find((n) => n.id === id)?.data,
  );
  expect(gates.map((g) => g.label)).toEqual(["RY(θ)", "RZ(θ)", "CNOT"]);
  expect(gates.slice(0, 2).map((g) => g.parameter)).toEqual(["0.1", "0.2"]);

  // collapsing restores the block and the position of the next one
  const next = { id: "next", position: { x: 900, y: 0 }, data: {} };
  const wide = openBlock(node, [node, next], [], qasm);
  if (typeof wide === "string") throw new Error(wide);
  const group = wide.nodes.find((n) => n.data?.circuitLevel)!;
  const restored = restoreCompactModel(group, wide.nodes, wide.edges);
  expect(restored.nodes).toHaveLength(2);
  expect(restored.nodes).toEqual(expect.arrayContaining([node, next]));
});
