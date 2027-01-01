import type { Edge, Node } from "reactflow";
import { describe, expect, test, vi } from "vitest";
import { buildCompileRequest } from "../backend";
import * as consts from "../constants";
import { findQiskitProblems } from "./qiskitSupport";

const problemsOf = (nodes: any[], edges: any[] = []) =>
  findQiskitProblems({ nodes, edges });
const reasonsOf = (node: Record<string, unknown>) =>
  problemsOf([{ id: "n", ...node }]).map((p) => p.reason);
const code = (statements: string) => ({
  type: "implementation",
  language: "openqasm",
  implementation: `OPENQASM 3.1;\ninclude "stdgates.inc";\n${statements}`,
});

test.each([
  { type: "qubit" },
  { type: "gate", gate: "toffoli" },
  { type: "gate-with-param", gate: "crx", parameter: 1 },
  { type: "encode", encoding: "angle" },
  { type: "prepare", quantumState: "ghz", size: 3 },
  { type: "operator", operator: "+" },
  { type: "qaoa" },
  { type: "vqe", ansatz: "RyRz" },
  { type: "grover", numQubits: "3" },
  { type: "universal-oracle", numQubits: 2, mode: "boolean" },
])("supports %j", (node) => {
  expect(reasonsOf(node)).toEqual([]);
});

test.each([
  [{ type: "gate-with-param", gate: "u3" }, "gate U3"],
  [{ type: "controlled-u" }, "controlled-U"],
  [{ type: "mcmt-gate" }, "multi-controlled"],
  [{ type: "encode", encoding: "amplitude" }, "amplitude encoding"],
  [{ type: "prepare", quantumState: "w", size: 3 }, "W state"],
  [{ type: "operator", operator: "*" }, "operator *"],
  [{ type: "vqe", ansatz: "UCCSD" }, "ansatz UCCSD"],
  [{ type: "grover", numQubits: 4 }, "up to 3 qubits"],
  [{ type: "universal-oracle", numQubits: 3, mode: "boolean" }, "up to 2"],
  [{ type: "implementation", language: "python" }, "Python"],
  [{ type: "plugin" }, "machine learning"],
  [{ type: "api-connector" }, "API"],
  [{ type: "string" }, 'type "string"'],
])("rejects %j", (node, reason) => {
  expect(reasonsOf(node)).toEqual([expect.stringContaining(reason)]);
});

describe("data blocks", () => {
  const nodes = [
    { id: "data", type: "int", value: 1 },
    { id: "encode", type: "encode", encoding: "basis" },
    { id: "repeat", type: "repeat", iterations: 2 },
  ];
  const to = (id: string) => ({ source: ["data", 0], target: [id, 0] });

  test("can be connected to an encoding", () => {
    expect(problemsOf(nodes, [to("encode")])).toEqual([]);
  });

  test("cannot be connected to other blocks", () => {
    expect(problemsOf(nodes, [to("encode"), to("repeat")])).toMatchObject([
      { nodeId: "data" },
    ]);
  });
});

describe("control structures", () => {
  const block = (...nodes: any[]) => ({ nodes, edges: [] });
  const ifElse = (condition: string, thenBlock = block()) => ({
    type: "if-then-else",
    condition,
    thenBlock,
    elseBlock: block(),
  });

  test.each(["c == 1", "c >= 2 && !(c == 3)", "c[0]", "c[1] == 0"])(
    "supports the condition %s",
    (condition) => {
      expect(reasonsOf(ifElse(condition))).toEqual([]);
    },
  );

  test.each(["true", "c", "!c", "c == true", "c + 1 == 2", "c == 1.5", "1"])(
    "rejects the condition %s",
    (condition) => {
      expect(reasonsOf(ifElse(condition))).toHaveLength(1);
    },
  );

  test("rejects a repeat with a condition", () => {
    expect(
      reasonsOf({ type: "repeat", condition: "a > 1", block: block() }),
    ).toHaveLength(1);
  });

  test("checks the nested blocks", () => {
    const nested = block(
      { id: "gate", type: "gate", gate: "x" },
      { id: "cu", type: "controlled-u" },
      { id: "data", type: "float", value: 1 },
      { id: "repeat", type: "repeat", iterations: 2, block: block() },
    );
    const problems = problemsOf([{ id: "if", ...ifElse("c == 1", nested) }]);
    expect(problems.map((p) => p.nodeId)).toEqual(["cu", "data", "repeat"]);
  });
});

test.each([
  "@leqo.input 0\nqubit[2] q; // two qubits\nh q;\ncx q[0], q[1];\nbit[2] c = measure q;",
  "gate f(t) a, b { rx(t/2) a; cx a, b; }\nqubit[3] q;\nf(-pi/2) q[0], q[{1}];",
  "qubit q; bit c; c = measure q; if (c == 1) { x q; } else { h q; }",
  "qubit[3] q;\nlet a = q[{0, 2}];\nx a;\nreset q[0];",
])("supports the custom code %j", (statements) => {
  expect(reasonsOf(code(statements))).toEqual([]);
});

test.each([
  "ctrl @ x q[0], q[1];",
  "inv @ s q[0];",
  "U(0, 0, 1) q[0];",
  "gphase(0.3);",
  "barrier q;",
  "int[8] a = 3;",
  "rx(sin(1)) q[0];",
  "rx(tau) q[0];",
  "rx(2**2) q[0];",
  "for int i in [0:1] { x q[i]; }",
  "measure q;",
])("rejects the custom code %j", (statement) => {
  const [reason] = reasonsOf(code(`qubit[2] q;\n${statement}`));
  expect(reason).toContain("OpenQASM code");
});

test("checks the request of a model", () => {
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  const node = (id: string, type: string, data: object) =>
    ({ id, type, position: { x: 0, y: 0 }, data }) as Node;
  const nodes = [
    node("q", consts.QubitNode, { size: 1 }),
    node("u", consts.GateNode, { label: "U1(λ)", parameter: "pi" }),
  ];
  const edges = [
    {
      id: "e",
      source: "q",
      target: "u",
      sourceHandle: "quantumHandleOutput0q",
      targetHandle: "quantumHandleInput0u",
    },
  ] as Edge[];
  const request = buildCompileRequest({}, nodes, edges, "qiskit");
  expect(request.compilation_target).toBe("qiskit");
  expect(findQiskitProblems(request)).toEqual([
    { nodeId: "u", reason: "the gate U1 is not supported" },
  ]);
  vi.restoreAllMocks();
});

test("supports QUBO blocks that leave the algorithm to the backend", () => {
  const nodes: any[] = [{ id: "q", type: "qubo", algorithms: ["QAOA", "VQE"] }];
  expect(findQiskitProblems({ nodes, edges: [] })).toEqual([]);
});
