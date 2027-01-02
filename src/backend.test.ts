import type { Edge, Node } from "reactflow";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  cuMatrixFormatError,
  isZeroIterations,
  measurementBasisError,
  startCompile,
} from "./backend";
import * as consts from "./constants";

test.each(["[[0, 1], [1, 0]]", "[[1]]"])(
  "cuMatrixFormatError accepts %s",
  (matrix) => {
    expect(cuMatrixFormatError(matrix)).toBeNull();
  },
);

test.each([
  [undefined, "enter a matrix"],
  [" ", "enter a matrix"],
  ["[[0, 1", "must be a list of rows"],
  ["5", "must be a list of rows"],
  ["[]", "must be square"],
  ["[[0, 1]]", "must be square"],
  ['[["i", 0], [0, 1]]', "only contain real numbers"],
])("cuMatrixFormatError rejects %j", (matrix, problem) => {
  expect(cuMatrixFormatError(matrix)).toContain(problem);
});

test.each([
  ["", "0,1"],
  ["x", "0,1"],
  ["XZ", "0,1"],
  ["XZ", ""],
])("measurementBasisError accepts %j for the indices %j", (basis, indices) => {
  expect(measurementBasisError(basis, indices)).toBeNull();
});

test.each([
  ["A", "0", "may only contain X, Y and Z"],
  ["XZ", "0,1,2", "one per index"],
])("measurementBasisError rejects %j for %j", (basis, indices, problem) => {
  expect(measurementBasisError(basis, indices)).toContain(problem);
});

test("isZeroIterations only matches the number 0", () => {
  expect(["0", " 00 ", 0].every(isZeroIterations)).toBe(true);
  expect(["1", "a>=0", "", undefined].some(isZeroIterations)).toBe(false);
});

const node = (type: string, data: Record<string, unknown>, id = "node") =>
  ({ id, type, position: { x: 0, y: 0 }, data }) as Node;

describe("startCompile", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Returns the request the backend would receive. */
  async function requestFor(
    nodes: Node[],
    edges: Edge[] = [],
    algorithms?: string[],
  ) {
    await startCompile("http://backend", {}, nodes, edges, "qasm", algorithms);
    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://backend/compile");
    return JSON.parse(options.body);
  }

  const backendNode = async (type: string, data: Record<string, unknown>) =>
    (await requestFor([node(type, data)])).nodes[0];

  test("sends gate angles in radians", async () => {
    const gate = await backendNode(consts.GateNode, {
      label: "RX(θ)",
      parameter: "180",
      parameterType: "degree",
    });
    expect(gate).toMatchObject({ type: "gate-with-param", gate: "rx" });
    expect(gate.parameter).toBeCloseTo(Math.PI, 10);
  });

  test("sends all angles of a U gate", async () => {
    const gate = await backendNode(consts.GateNode, {
      label: "U2(φ,λ)",
      parameter: "0,pi",
    });
    expect(gate).toMatchObject({ gate: "u2", parameters: [0, Math.PI] });
  });

  test("sends the matrix of a CU gate", async () => {
    expect(
      await backendNode(consts.GateNode, {
        label: "CU",
        controlValue: "0",
        matrix: "[[0, 1], [1, 0]]",
      }),
    ).toMatchObject({
      type: "controlled-u",
      controlValue: 0,
      matrix: [
        [0, 1],
        [1, 0],
      ],
    });
  });

  test.each([
    [{ label: "Encode Value", encodingType: "Matrix Encoding" }, "matrix"],
    [{ label: "Encode Value", encodingType: "matrix" }, "matrix"],
    [{ label: "Angle Encoding" }, "angle"],
    [{ label: "Matrix Encoding" }, "matrix"],
  ])("maps the encoding of %j", async (data, encoding) => {
    expect(await backendNode(consts.StatePreparationNode, data)).toMatchObject({
      type: "encode",
      encoding,
    });
  });

  test.each([
    [{ label: "Basis Encoding", decimalPrecision: 2 }, "basis", 0.005],
    [
      {
        label: "Encode Value",
        encodingType: "Basis Encoding",
        maxError: "0.01",
      },
      "basis",
      0.01,
    ],
    [
      { label: "Amplitude Encoding", maxProbabilityError: "0.1" },
      "amplitude",
      0.1,
    ],
    [
      { label: "Schmidt Decomposition", maxProbabilityError: "0" },
      "schmidt",
      0,
    ],
  ])("sends the max error of %j", async (data, encoding, maxError) => {
    expect(await backendNode(consts.StatePreparationNode, data)).toMatchObject({
      encoding,
      maxError,
    });
  });

  test.each([
    [{ label: "Matrix Encoding" }, 1],
    [
      { label: "Encode Value", encodingType: "Matrix Encoding", time: "0.1" },
      0.1,
    ],
  ])("sends the time of %j", async (data, time) => {
    expect(await backendNode(consts.StatePreparationNode, data)).toMatchObject({
      encoding: "matrix",
      time,
    });
  });

  test("sends the register of a matrix encoding as its second input", async () => {
    const request = await requestFor(
      [
        node(consts.QubitNode, { size: "1", outputs: [{ size: "1" }] }, "q"),
        node(consts.StatePreparationNode, { label: "Matrix Encoding" }, "m"),
      ],
      [
        {
          id: "e",
          source: "q",
          sourceHandle: "quantumHandlequbitNodeOutput0q",
          target: "m",
          targetHandle: "quantumHandleStatePreparationInput1m",
        },
      ],
    );
    expect(request.edges).toMatchObject([
      { source: ["q", 0], target: ["m", 1], size: 1 },
    ]);
  });

  test.each([
    [undefined, "Z"],
    [" ", "Z"],
    [" XZ ", "XZ"],
  ])("sends for the basis %j the basis %s", async (basis, expected) => {
    expect(await backendNode(consts.MeasurementNode, { basis })).toMatchObject({
      basis: expected,
    });
  });

  test.each([
    ["0,1", [0, 1]],
    ["[[0,1],[1,2]]", [0, 1, 1, 2]],
    ["[0,1],[1,2]", [0, 1, 1, 2]],
    ["[.5, -.5]", [0.5, -0.5]],
  ])("sends the array %j as a flat list", async (value, values) => {
    expect(
      await backendNode(consts.DataTypeNode, { dataType: "Array", value }),
    ).toMatchObject({ type: "array", values });
  });

  test("takes the inverse of a QFT from the node type", async () => {
    expect(await backendNode(consts.InverseQFTNode, {})).toMatchObject({
      inverse: true,
    });
  });

  test("replaces the old comparison operator", async () => {
    expect(
      await backendNode(consts.OperatorNode, { operator: "=" }),
    ).toMatchObject({ type: "operator", operator: "==" });
  });

  test("does not replace a Deutsch-Jozsa mask of 0 by the default", async () => {
    expect(
      await backendNode(consts.DeutschJozsaNode, { balancedMask: 0 }),
    ).toMatchObject({ numQubits: 3, balancedMask: 0 });
  });

  describe("QAOA", () => {
    const qaoa = (data: Record<string, unknown>) =>
      node(consts.QAOANode, data, "qaoa");
    const graph = (value: unknown) =>
      node(consts.DataTypeNode, { dataType: "Array", value }, "g");
    const graphToQaoa: Edge = {
      id: "e0",
      source: "g",
      sourceHandle: "classicalHandleDataTypeOutput0g",
      target: "qaoa",
      targetHandle: "classicalHandleQAOAInput0qaoa",
    };

    test("sends the default settings if nothing is connected", async () => {
      expect(await backendNode(consts.QAOANode, {})).toEqual({
        id: "node",
        type: "qaoa",
        p: 1,
        problem: "MaxCut",
        optimizer: "COBYLA",
        edges: "[]",
        gamma: "",
        beta: "",
        maxIterations: null,
        outputIdentifier: "qaoa_reg",
      });
    });

    test("sends the settings of the block", async () => {
      const data = {
        p: 2,
        problem: "GraphColoring",
        optimizer: "SPSA",
        gamma: "0.1,0.2",
        beta: "0.3,0.4",
        outputIdentifier: "q",
      };
      expect(await backendNode(consts.QAOANode, data)).toMatchObject(data);
    });

    test.each([
      ["[[0,1],[1,2]]"],
      [
        [
          [0, 1],
          [1, 2],
        ],
      ],
    ])("sends the connected edges %j inside the block", async (value) => {
      const request = await requestFor([graph(value), qaoa({})], [graphToQaoa]);
      expect(request.nodes[1].edges).toBe("[[0,1],[1,2]]");
      expect(request.edges).toEqual([]);
    });

    test.each([
      ["MaxCut", "[[0,1],[1,2]]", 3],
      ["MaxCut", "[0,1],[1,2]", 3],
      ["GraphColoring", "[[0,1],[1,3]]", 4],
      ["Max2SAT", "[[0,1],[1,2]]", 3],
      ["Max2SAT", "[[1,2],[2,3]]", 3],
      ["Max2SAT", "[[1,-2]]", 2],
    ])("computes the qubits of %s on %s", async (problem, value, size) => {
      const request = await requestFor(
        [
          graph(value),
          qaoa({ problem, outputs: [{ identifier: "q", size: "" }] }),
          node(consts.MeasurementNode, {}, "m"),
        ],
        [
          graphToQaoa,
          {
            id: "e1",
            source: "qaoa",
            sourceHandle: "quantumHandleQAOAOutput0qaoa",
            target: "m",
            targetHandle: "quantumHandleMeasurementInput0m",
          },
        ],
      );
      expect(request.edges).toEqual([
        { source: ["qaoa", 0], target: ["m", 0], size, identifier: "q" },
      ]);
    });
  });

  const array = (id: string, value: string) =>
    node(consts.DataTypeNode, { dataType: "Array", value }, id);

  describe("VQE", () => {
    const toVqe = (source: string, input: number): Edge => ({
      id: `e-${source}`,
      source,
      sourceHandle: `classicalHandleDataTypeOutput0${source}`,
      target: "vqe",
      targetHandle: `classicalHandleVQEInput${input}vqe`,
    });

    test("sends the default settings if nothing is connected", async () => {
      expect(await backendNode(consts.VQENode, {})).toEqual({
        id: "node",
        type: "vqe",
        problem: "Hamiltonian",
        observable: "Z0Z1",
        numQubits: 2,
        ansatz: "HardwareEfficient",
        layers: 1,
        parameters: "",
        optimizer: "NELDER_MEAD",
        maxIterations: null,
        outputIdentifier: "vqe_reg",
      });
    });

    test("sends the settings of the block", async () => {
      const data = {
        problem: "Hamiltonian",
        observable: "0.5*X0 - Z2",
        numQubits: 3,
        ansatz: "RyRz",
        layers: 2,
        optimizer: "SPSA",
        outputIdentifier: "q",
      };
      expect(await backendNode(consts.VQENode, data)).toMatchObject(data);
    });

    test("does not replace an emptied Hamiltonian by the default", async () => {
      expect(
        await backendNode(consts.VQENode, { observable: "" }),
      ).toMatchObject({ observable: "" });
    });

    test("sends coefficients at the front of their term", async () => {
      expect(
        await backendNode(consts.VQENode, { observable: "Z0Z1 - Y1*0.4" }),
      ).toMatchObject({ observable: "Z0Z1 - 0.4*Y1" });
    });

    test("sends the connected edges and angles inside the block", async () => {
      const request = await requestFor(
        [
          array("angles", "[0.1, 0.2, 0.3, 0.4]"),
          array("graph", "[[0,1]]"),
          node(consts.VQENode, { problem: "MaxCut", observable: "Z0" }, "vqe"),
        ],
        [toVqe("angles", 0), toVqe("graph", 1)],
      );
      expect(request.nodes[2]).toMatchObject({
        problem: "MaxCut",
        parameters: "0.1, 0.2, 0.3, 0.4",
        edges: "[[0,1]]",
      });
      expect(request.nodes[2]).not.toHaveProperty("observable");
      expect(request.edges).toEqual([]);
    });

    test.each([
      [{ numQubits: 3 }, "", 3],
      [{ problem: "MaxCut" }, "[[0,1],[1,2]]", 3],
      [{ problem: "MaxCut" }, "[0,1],[1,3]", 4],
      [{ problem: "Max2SAT" }, "[[1,-2]]", 2],
      [{ problem: "MaxCut" }, "", null],
      [{ problem: "MaxCut" }, "[[0,1", null],
    ])("computes the qubits of %j on %j", async (data, edges, size) => {
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const request = await requestFor(
        [
          array("graph", edges),
          node(
            consts.VQENode,
            { ...data, outputs: [{ identifier: "q", size: "" }] },
            "vqe",
          ),
          node(consts.MeasurementNode, {}, "m"),
        ],
        [
          toVqe("graph", 1),
          {
            id: "e1",
            source: "vqe",
            sourceHandle: "quantumHandleVQEOutput0vqe",
            target: "m",
            targetHandle: "quantumHandleMeasurementInput0m",
          },
        ],
      );
      expect(request.edges).toEqual([
        { source: ["vqe", 0], target: ["m", 0], size, identifier: "q" },
      ]);
    });
  });

  describe("clustering", () => {
    const clustering = (kind: string, data: Record<string, unknown> = {}) =>
      backendNode(consts.PluginNode, {
        label: `${kind} Clustering`,
        pluginName: `${kind} Clustering`,
        ...data,
      });

    // New blocks and models saved without these settings.
    test.each([
      [
        "Quantum",
        undefined,
        { clusteringAlgorithm: "k-means", variant: "negative_rotation" },
      ],
      ["Classical", undefined, { clusteringAlgorithm: "k-means" }],
      ["Classical", "k-medoids", { initEnum: "random", algorithmEnum: "pam" }],
      [
        "Classical",
        "optics",
        { methodEnum: "xi", metricEnum: "euclidean", algorithmEnum: "auto" },
      ],
    ])(
      "%s Clustering (%s) sends the displayed defaults",
      async (kind, clusteringAlgorithm, expected) => {
        expect(await clustering(kind, { clusteringAlgorithm })).toMatchObject(
          expected,
        );
      },
    );

    test.each([
      ["optics", "pam", "auto"],
      ["k-medoids", "kd_tree", "pam"],
    ])(
      "%s replaces the algorithm %s of another clustering algorithm",
      async (clusteringAlgorithm, algorithm, expected) => {
        expect(
          await clustering("Classical", { clusteringAlgorithm, algorithm }),
        ).toMatchObject({ algorithmEnum: expected });
      },
    );

    test.each([
      [
        "Quantum",
        { variant: "state_prepartion" },
        { variant: "state_preparation" },
      ],
      [
        "Quantum",
        { clusteringAlgorithm: "quantum-k-means" },
        { clusteringAlgorithm: "k-means", variant: "negative_rotation" },
      ],
      [
        "Classical",
        {
          clusteringAlgorithm: "k-medoids",
          initializationMethod: "k-medoids++",
        },
        { initEnum: "k_medoids_pp" },
      ],
    ])(
      "%s Clustering replaces old values of saved models: %j",
      async (kind, data, expected) => {
        expect(await clustering(kind, data)).toMatchObject(expected);
      },
    );

    const input = (parameter: string, data_type: string) => ({
      parameter,
      data_type,
      content_type: ["text/plain"],
      required: true,
    });

    test("k-medoids blocks of saved models have no ports for their dropdowns", async () => {
      const { inputs, ...block } = await clustering("Classical", {
        clusteringAlgorithm: "k-medoids",
        initializationMethod: "build",
        algorithm: "alternate",
        dataInputs: [
          input("numberOfClusters", "int"),
          input("maxIterations", "int"),
          input("initializationMethod", "string"),
          input("algorithm", "string"),
        ],
      });
      expect(inputs.map((i: any) => i.parameter)).toEqual([
        "numberOfClusters",
        "maxIterations",
      ]);
      expect(block).toMatchObject({
        initEnum: "build",
        algorithmEnum: "alternate",
      });
    });

    test("OPTICS blocks of saved models send minSteepness as float", async () => {
      const { inputs } = await clustering("Classical", {
        clusteringAlgorithm: "optics",
        dataInputs: [input("leafSize", "int"), input("minSteepness", "int")],
      });
      expect(inputs).toMatchObject([
        { parameter: "leafSize", dataType: "int" },
        { parameter: "minSteepness", dataType: "float" },
      ]);
    });

    test("the Minkowski metric sends the displayed p-value", async () => {
      expect(
        await clustering("Classical", {
          clusteringAlgorithm: "optics",
          metric: "minkowski",
        }),
      ).toMatchObject({ metricEnum: "minkowski", minkowskiP: 2 });
    });

    test("keeps the selected settings", async () => {
      expect(
        await clustering("Classical", {
          clusteringAlgorithm: "optics",
          method: "dbscan",
          metric: "minkowski",
          minkowskiPValue: 3,
          algorithm: "brute",
        }),
      ).toMatchObject({
        methodEnum: "dbscan",
        metricEnum: "minkowski",
        minkowskiP: 3,
        algorithmEnum: "brute",
      });
    });

    test("other plugins get no clustering settings", async () => {
      const plugin = await backendNode(consts.PluginNode, {
        label: "Quantum Neural Network",
        pluginName: "Quantum Neural Network",
      });
      expect(plugin).not.toHaveProperty("clusteringAlgorithm");
      expect(plugin).not.toHaveProperty("variant");
    });
  });

  describe("QUBO Solver", () => {
    const MATRIX = "[-1,2,0],[0,-1,3],[0,0,1]";

    const toQubo: Edge = {
      id: "e-matrix",
      source: "matrix",
      sourceHandle: "classicalHandleDataTypeOutput0matrix",
      target: "qubo",
      targetHandle: "classicalHandleQUBOInput0qubo",
    };

    const quboRequest = (
      data: Record<string, unknown>,
      algorithms?: string[],
    ) =>
      requestFor(
        [
          array("matrix", MATRIX),
          node(
            consts.QUBONode,
            { outputs: [{ identifier: "", size: "" }], ...data },
            "qubo",
          ),
          node(consts.MeasurementNode, {}, "m"),
        ],
        [
          toQubo,
          {
            id: "e1",
            source: "qubo",
            sourceHandle: "quantumHandlequboOutput0qubo",
            target: "m",
            targetHandle: "quantumHandleMeasurementInput0m",
          },
        ],
        algorithms,
      );

    const defaults = {
      id: "qubo",
      qubo: "[[-1,2,0],[0,-1,3],[0,0,1]]",
      goal: "minimize",
      optimizer: "COBYLA",
      maxIterations: null,
      outputIdentifier: "qubo_reg",
    };

    test("leaves the selection of the algorithm to the backend", async () => {
      const request = await quboRequest({});
      expect(request.nodes[1]).toEqual({
        ...defaults,
        type: "qubo",
        algorithms: ["QAOA", "VQE"],
        runOn: "simulator",
      });
      expect(request.edges).toEqual([
        {
          source: ["qubo", 0],
          target: ["m", 0],
          size: 3,
          identifier: "qubo_reg",
        },
      ]);
    });

    test("sends the settings of the block", async () => {
      const data = {
        goal: "maximize",
        runOn: "quantum_computer",
        optimizer: "SPSA",
        maxIterations: 200,
        outputIdentifier: "q",
      };
      const request = await quboRequest({ ...data, layers: 3 }, ["VQE"]);
      expect(request.nodes[1]).toEqual({
        ...defaults,
        ...data,
        type: "qubo",
        algorithms: ["VQE"],
      });
    });

    test("is sent as QAOA or VQE if the user chose one", async () => {
      const qaoa = await quboRequest({ algorithm: "QAOA", layers: 2 });
      expect(qaoa.nodes[1]).toEqual({
        ...defaults,
        type: "qaoa",
        problem: "QUBO",
        p: 2,
        edges: "",
        gamma: "",
        beta: "",
      });
      fetchMock.mockClear();
      const vqe = await quboRequest({ algorithm: "VQE" });
      expect(vqe.nodes[1]).toEqual({
        ...defaults,
        type: "vqe",
        problem: "QUBO",
        ansatz: "HardwareEfficient",
        layers: 1,
        parameters: "",
      });
    });

    test("is not sent without a matrix", async () => {
      await expect(backendNode(consts.QUBONode, {})).rejects.toThrow("empty");
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  test.each([consts.QAOANode, consts.VQENode])(
    "sends the maximum number of iterations of %s",
    async (type) => {
      expect(await backendNode(type, {})).toMatchObject({
        maxIterations: null,
      });
      fetchMock.mockClear();
      expect(await backendNode(type, { maxIterations: 50 })).toMatchObject({
        maxIterations: 50,
      });
    },
  );

  test("puts X gates around a control on 0", async () => {
    const edges: Edge[] = [
      {
        id: "e0",
        source: "q0",
        sourceHandle: "quantumHandleDynamicOutput0q0",
        target: "cnot",
        targetHandle: "quantumHandleGateInput0cnot",
      },
      {
        id: "e1",
        source: "q1",
        sourceHandle: "quantumHandleDynamicOutput0q1",
        target: "cnot",
        targetHandle: "quantumHandleGateInput1cnot",
      },
    ];
    const request = await requestFor(
      [
        node(consts.QubitNode, { size: 1 }, "q0"),
        node(consts.QubitNode, { size: 1 }, "q1"),
        node(consts.GateNode, { label: "CNOT", controlValue: "0" }, "cnot"),
      ],
      edges,
    );
    expect(request.nodes.map((n: any) => n.gate ?? n.type)).toEqual([
      "qubit",
      "qubit",
      "x",
      "cnot",
      "x",
    ]);
    expect(request.edges.map((e: any) => [e.source, e.target])).toEqual([
      [
        ["q0", 0],
        ["cnot-x-before-0", 0],
      ],
      [
        ["q1", 0],
        ["cnot", 1],
      ],
      [
        ["cnot-x-before-0", 0],
        ["cnot", 0],
      ],
      [
        ["cnot", 0],
        ["cnot-x-after-0", 0],
      ],
    ]);
  });

  test("keeps the X gates in the branch of their gate", async () => {
    const ifElse = {
      ...node(consts.IfElseNode, {}, "if"),
      width: 1000,
      height: 1000,
    };
    const cnot = {
      ...node(consts.GateNode, { label: "CNOT", controlValue: "0" }, "cnot"),
      position: { x: 100, y: 700 }, // lower half: else
    };
    const request = await requestFor([ifElse, cnot]);
    expect(request.nodes).toHaveLength(1);
    expect(request.nodes[0].thenBlock.nodes).toEqual([]);
    expect(request.nodes[0].elseBlock.nodes.map((n: any) => n.id)).toEqual([
      "cnot-x-before-0",
      "cnot",
      "cnot-x-after-0",
    ]);
  });

  test.each([
    [
      "an invalid angle",
      consts.GateNode,
      { label: "RX(θ)", parameter: "abc" },
      'Invalid gate parameter "abc"',
    ],
    [
      "an invalid U gate angle",
      consts.GateNode,
      { label: "U2(φ,λ)", parameter: "0,abc" },
      'Invalid gate parameter "abc"',
    ],
    [
      "an invalid CU matrix",
      consts.GateNode,
      { label: "CU", matrix: "[[0, 1]]" },
      "CU gate: the matrix must be square",
    ],
    [
      "a Repeat with 0 iterations",
      consts.ControlStructureNode,
      { condition: "0" },
      "Repeat must run at least once",
    ],
  ])("sends no request for %s", async (_, type, data, message) => {
    await expect(requestFor([node(type, data)])).rejects.toThrow(message);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
