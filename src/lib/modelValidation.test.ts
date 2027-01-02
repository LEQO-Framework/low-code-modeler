import { describe, expect, test } from "vitest";
import { QAOANode, QUBONode, VQENode } from "@/constants";
import { qaoa, qubo, vqe } from "@/constants/exampleModels";
import { validateModelStructure } from "./modelValidation";

const errorsOf = (type: string, data: Record<string, unknown>) =>
  validateModelStructure({ nodes: [{ id: "node", type, data }], edges: [] })
    .errors.map((e) => e.description)
    .join("\n");

describe("gate angles", () => {
  test.each([
    ["RX(θ)", "90"],
    ["RX(θ)", "-pi/2"],
    ["U2(φ,λ)", "0,pi/2"],
  ])("accepts for %s the angle %j", (label, parameter) => {
    expect(errorsOf("gateNode", { label, parameter })).toBe("");
  });

  test.each([
    ["RX(θ)", "pi/", "a numeric value"],
    ["RX(θ)", "1,2", "a numeric value"],
    ["U2(φ,λ)", "0", "2 comma-separated angle(s)"],
    ["U2(φ,λ)", "0,", "2 comma-separated angle(s)"],
  ])("rejects for %s the angle %j", (label, parameter, expected) => {
    expect(errorsOf("gateNode", { label, parameter })).toContain(
      `must be ${expected}, but is "${parameter}"`,
    );
  });
});

describe("clustering", () => {
  const kMedoids = (initializationMethod: string) =>
    errorsOf("pluginNode", {
      label: "Classical Clustering",
      pluginName: "Classical Clustering",
      clusteringAlgorithm: "k-medoids",
      initializationMethod,
    });

  // "k-medoids++" is the value of older models
  test.each(["build", "heuristic", "random", "k_medoids_pp", "k-medoids++"])(
    "accepts the initialization method %s",
    (method) => {
      expect(kMedoids(method)).toBe("");
    },
  );

  test("rejects an unknown initialization method", () => {
    expect(kMedoids("pam")).toContain('invalid value "pam"');
  });

  // "state_prepartion" is the value of older models
  test.each([
    ["state_preparation", ""],
    ["state_prepartion", ""],
    ["other", 'invalid value "other"'],
  ])("checks the quantum variant %s", (variant, expected) => {
    const errors = errorsOf("pluginNode", {
      label: "Quantum Clustering",
      pluginName: "Quantum Clustering",
      clusteringAlgorithm: "k-means",
      variant,
    });
    expect(expected ? errors.includes(expected) : errors === "").toBe(true);
  });

  /** Errors of a block with a data node connected to each of the given ports. */
  const portErrors = (
    kind: string,
    clusteringAlgorithm: string,
    ports: [name: string, value: string, dataType?: string][],
  ) => {
    const sources = ports.map(([, value, dataType = "number"], index) => ({
      id: `source-${index}`,
      type: "dataTypeNode",
      data: { dataType, value },
    }));
    const block = {
      id: "block",
      type: "pluginNode",
      data: {
        label: `${kind} Clustering`,
        pluginName: `${kind} Clustering`,
        clusteringAlgorithm,
        dataInputs: ports.map(([parameter]) => ({ parameter })),
      },
    };
    const edges = sources.map((source, index) => ({
      id: `edge-${index}`,
      source: source.id,
      target: "block",
      sourceHandle: `classicalHandleDataTypeOutput0${source.id}`,
      targetHandle: `classicalHandlePluginInput${index}block`,
    }));
    return validateModelStructure({ nodes: [...sources, block], edges })
      .errors.map((e) => e.description)
      .join("\n");
  };

  // New k-means blocks and blocks whose algorithm was switched order the ports differently.
  test.each([
    [["relativeResidual", "maxIterations"]],
    [["maxIterations", "relativeResidual"]],
  ])("checks the k-means ports in the order %j", (order) => {
    const check = (values: Record<string, string>) =>
      portErrors("Classical", "k-means", [
        ["entityPointsUrl", "points.csv", "file"],
        ["numberOfClusters", "2"],
        ...order.map((port): [string, string] => [port, values[port]]),
      ]);
    expect(check({ relativeResidual: "0.5", maxIterations: "10" })).toBe("");
    const errors = check({ relativeResidual: "-1", maxIterations: "2.5" });
    expect(errors).toMatch(/"Relative Residual" .* must be at least 0/);
    expect(errors).toMatch(/"Max Iterations" .* must be an integer/);
  });

  test.each([
    ["Quantum", "k-means", "numberOfClusters", "0", "at least 1"],
    ["Quantum", "k-means", "tolerance", "-1", "at least 0"],
    ["Classical", "k-medoids", "maxIterations", "2.5", "an integer"],
    ["Classical", "optics", "leafSize", "0.5", "an integer"],
    ["Classical", "optics", "minSteepness", "-0.1", "at least 0"],
    ["Classical", "optics", "minSteepness", "1", "less than 1"],
  ])("%s %s rejects %s = %s", (kind, algorithm, port, value, expected) => {
    expect(portErrors(kind, algorithm, [[port, value]])).toContain(
      `must be ${expected}`,
    );
  });

  test.each([
    ["minSteepness", "0"],
    ["minSteepness", "0.05"],
    ["maxDistance", "-1"],
    ["epsilon", "0.5"],
  ])("OPTICS accepts %s = %s", (port, value) => {
    expect(portErrors("Classical", "optics", [[port, value]])).toBe("");
  });

  test("rejects a string for a number", () => {
    expect(
      portErrors("Classical", "k-means", [["numberOfClusters", "a", "string"]]),
    ).toContain('expects "number" but receives "string"');
  });
});

describe("comparison operator", () => {
  const operatorErrors = (operator: string) =>
    errorsOf("quantumOperatorNode", {
      label: "Quantum Comparison Operator",
      operator,
    });
  const invalid = '"Operator" has the invalid value';

  test('accepts "=" from older models', () => {
    expect(operatorErrors("=")).not.toContain(invalid);
  });

  test("rejects an unknown operator", () => {
    expect(operatorErrors("abc")).toContain(`${invalid} "abc"`);
  });
});

describe("control value", () => {
  test("accepts one digit per control", () => {
    expect(errorsOf("gateNode", { label: "Toffoli", controlValue: "01" })).toBe(
      "",
    );
  });

  test("rejects a wrong number of digits", () => {
    expect(
      errorsOf("gateNode", { label: "Toffoli", controlValue: "0" }),
    ).toContain('"Control Value" has the invalid value "0"');
  });
});

describe("QAOA", () => {
  const errorsFor = (
    data: Record<string, unknown>,
    inputs: (string | undefined)[] = [],
  ) => {
    const connected = inputs.flatMap((value, i) =>
      value === undefined ? [] : [{ value, i }],
    );
    return validateModelStructure({
      nodes: [
        { id: "qaoa", type: QAOANode, data: { label: "QAOA Ansatz", ...data } },
        ...connected.map(({ value, i }) => ({
          id: `in${i}`,
          type: "dataTypeNode",
          data: { dataType: "Array", value },
        })),
      ],
      edges: connected.map(({ i }) => ({
        id: `e${i}`,
        source: `in${i}`,
        sourceHandle: `classicalHandleDataTypeOutput0in${i}`,
        target: "qaoa",
        targetHandle: `classicalHandleQAOAInput${i}qaoa`,
      })),
    })
      .errors.map((e) => e.description)
      .join("\n");
  };

  test.each([
    [{}, ["[[0,1],[1,2]]"]],
    [{}, ["[0,1],[1,2]", "0.5", "0.2"]],
    [{ problem: "GraphColoring", p: 2 }, ["[[0,1]]", undefined, "[0.1,0.2]"]],
    [{ problem: "Max2SAT" }, ["[[1,-2],[1,1]]"]],
  ])("accepts %j with the inputs %j", (data, inputs) => {
    expect(errorsFor(data, inputs)).toBe("");
  });

  test.each([
    [{}, [], 'Required input "Edges"'],
    [{}, ["[[0,0]]"], "Edges (MaxCut): edge [0,0] connects vertex 0 with"],
    [{}, ["[[0,1]]", "0.1,0.2"], "Gamma (γ) has 2 value(s) but p = 1"],
    [{ p: 2 }, ["[[0,1]]", undefined, "0.1"], "Beta (β) has 1 value(s)"],
    [{ problem: "TSP" }, ["[[0,1]]"], '"Problem" has the invalid value'],
    [{ problem: "Max2SAT" }, ["[[1]]"], "Clauses (Max2SAT): clause [1] is not"],
    [{ problem: "Max2SAT" }, ["[[0,-1]]"], "0 is not allowed"],
  ])("rejects %j with the inputs %j", (data, inputs, message) => {
    expect(errorsFor(data, inputs)).toContain(message);
  });

  test("accepts the example model", () => {
    expect(validateModelStructure(qaoa).errors).toEqual([]);
  });
});

describe("VQE", () => {
  const errorsFor = (
    data: Record<string, unknown>,
    inputs: (string | undefined)[] = [],
    source: Record<string, unknown> = {},
  ) => {
    const connected = inputs.flatMap((value, i) =>
      value === undefined ? [] : [{ value, i }],
    );
    return validateModelStructure({
      nodes: [
        { id: "vqe", type: VQENode, data: { label: "VQE Ansatz", ...data } },
        ...connected.map(({ value, i }) => ({
          id: `in${i}`,
          type: "dataTypeNode",
          data: { dataType: "Array", value },
          ...source,
        })),
      ],
      edges: connected.map(({ i }) => ({
        id: `e${i}`,
        source: `in${i}`,
        sourceHandle: `classicalHandleDataTypeOutput0in${i}`,
        target: "vqe",
        targetHandle: `classicalHandleVQEInput${i}vqe`,
      })),
    })
      .errors.map((e) => e.description)
      .join("\n");
  };

  test.each([
    [{}, []],
    [{ observable: "Z0Z1 - Y1*0.4", ansatz: "RyRz" }, []],
    [{}, ["[0.1,0.2,0.3,0.4]"]],
    [{ numQubits: 3, layers: 2, ansatz: "RyRz" }, [Array(18).fill(1).join()]],
    [{ problem: "MaxCut" }, [undefined, "[[0,1],[1,2]]"]],
    [{ problem: "GraphColoring" }, ["1,2,3,4,5,6", "[[0,1],[1,2]]"]],
    [{ problem: "Max2SAT" }, ["1,2,3,4", "[[1,-2]]"]],
  ])("accepts %j with the inputs %j", (data, inputs) => {
    expect(errorsFor(data, inputs)).toBe("");
  });

  test.each([
    [{ observable: "Z7" }, [], "uses qubit 7, but there are only 2 qubits"],
    [{ observable: "" }, [], "The Hamiltonian is empty."],
    [{ problem: "MaxCut" }, [], 'Required input "Edges"'],
    [{ problem: "TSP" }, [undefined, "[[0,1]]"], '"Problem" has the invalid'],
    [{ layers: 0 }, [], '"Layers" is 0, below the minimum of 1'],
    [{ problem: "MaxCut" }, [undefined, "[[0,0]]"], "connects vertex 0 with"],
    [{ problem: "Max2SAT" }, [undefined, "[[0,-1]]"], "0 is not allowed"],
    [{ problem: "Max2SAT" }, [undefined, "[[1]]"], "clause [1] is not a pair"],
    [{ problem: "Max2SAT" }, [undefined, "[[1,2]"], "not a list of clauses"],
    [{ problem: "Max2SAT" }, [undefined, "[]"], "the list of clauses is empty"],
    [
      {},
      ["0.1,0.2"],
      "has 2 value(s), but 2 qubit(s) and 1 layer(s) require 4",
    ],
    [{ problem: "MaxCut" }, ["1,2", "[[0,1],[1,2]]"], "require 6"],
    [{}, [undefined, "[[0,1]]"], "non-existent port"],
  ])("rejects %j with the inputs %j", (data, inputs, message) => {
    expect(errorsFor(data, inputs)).toContain(message);
  });

  test("accepts the example model", () => {
    expect(validateModelStructure(vqe).errors).toEqual([]);
  });

  test("only takes its inputs from an array block", () => {
    const source = { type: "classicalOperatorNode", data: {} };
    expect(errorsFor({}, ["1"], source)).toContain(
      '"Parameters (θ)" must be connected to an Array block.',
    );
  });
});

describe("QUBO", () => {
  const errorsFor = (data: Record<string, unknown>, source?: object) =>
    validateModelStructure({
      nodes: [
        { id: "qubo", type: QUBONode, data: { label: "QUBO Solver", ...data } },
        ...(source ? [{ id: "in", type: "dataTypeNode", ...source }] : []),
      ],
      edges: source
        ? [
            {
              id: "e",
              source: "in",
              sourceHandle: "classicalHandledataTypeNodeOutput0in",
              target: "qubo",
              targetHandle: "classicalHandleQUBOInput0qubo",
            },
          ]
        : [],
    })
      .errors.map((e) => e.description)
      .join("\n");
  const array = (value: string) => ({ data: { dataType: "Array", value } });
  const matrix = array("[-1,2],[0,-1]");

  test("accepts the example model", () => {
    expect(validateModelStructure(qubo).errors).toEqual([]);
  });

  test("needs a connected matrix", () => {
    expect(errorsFor({}, matrix)).toBe("");
    expect(errorsFor({})).toContain("QUBO matrix");
  });

  test.each([
    [{ algorithm: "Grover" }, '"Algorithm" has the invalid value'],
    [{ layers: 0 }, '"Layers" is 0'],
    [{ maxIterations: 0 }, '"Max. iterations" is 0'],
    [{ goal: "both" }, '"Goal" has the invalid value'],
    [{ runOn: "laptop" }, '"Run on" has the invalid value'],
  ])("rejects %j", (data, message) => {
    expect(errorsFor(data, matrix)).toContain(message);
  });

  test("checks the connected matrix", () => {
    expect(errorsFor({}, array("[1,2]"))).toContain("must be square");
    expect(errorsFor({}, array("[1,0],[0,1]"))).toContain(
      "The QUBO needs at least one coupling",
    );
    expect(
      errorsFor({}, { type: "classicalOperatorNode", data: {} }),
    ).toContain('"QUBO matrix" must be connected to an Array block.');
  });
});

describe("computed values of a domain block", () => {
  const warningsOf = (expression: string) =>
    validateModelStructure({
      nodes: [
        {
          id: "node",
          type: "editableNode",
          data: {
            label: "MPS Sampler",
            propertyValues: { size: "60" },
            computedValues: {
              inputs: { n: { block: "self", property: "size" } },
              values: [{ name: "qubits", expression }],
              warnings: [{ when: "qubits > 54", message: "needs {qubits} qubits" }],
            },
          },
        },
      ],
      edges: [],
    })
      .warnings.map((w) => w.description)
      .join("\n");

  test("reports the warnings of the profile", () => {
    expect(warningsOf("n")).toContain("needs 60 qubits");
    expect(warningsOf("n / 2")).not.toContain("qubits");
  });

  test("reports invalid formulas of the profile", () => {
    expect(warningsOf("n + x")).toContain(
      'invalid formula of the domain profile, value "qubits": Unknown variable "x"',
    );
  });
});
