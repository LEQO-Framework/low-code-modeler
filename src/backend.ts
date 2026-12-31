import { Edge, Node } from "reactflow";
import * as consts from "./constants";
import type { components } from "./backend.types";
import {
  getPayloadEntries,
  isApiConnectorNode,
  normalizeApiConnector,
  toBackendApiConnector,
} from "./lib/apiConnector";
import { failedJobIssues, rejectedRequestIssues } from "./lib/backendErrors";
import { expandZeroControls } from "./lib/controlValue";
import { maxErrorForBackend } from "./lib/encodingError";
import { timeForBackend } from "./lib/matrixEncoding";
import { evaluateAngle, gateAngleInRadians } from "./lib/gateAngles";
import type { ModelValidationItem } from "./lib/modelValidation";
import { graphQubits, isHamiltonian, normalizeOperator } from "./lib/nodeSpecs";
import { coefficientsFirst } from "./lib/pauliSum";
import { parseQubo, quboHandle, selectableAlgorithms } from "./lib/qubo";

type CompileRequest = components["schemas"]["CompileRequest"];
type BackendNode = CompileRequest["nodes"][0];
type BackendEdge = CompileRequest["edges"][0];
export type StatusResult = components["schemas"]["StatusBody"];

function summarizeIssues(issues: ModelValidationItem[]): string {
  const more = issues.length > 1 ? ` (and ${issues.length - 1} more)` : "";
  return `${issues[0]?.description ?? "Unknown error"}${more}`;
}

/** Raised when the low-code backend reports a job with status "failed". */
export class BackendJobFailedError extends Error {
  constructor(
    readonly issues: ModelValidationItem[],
    /** HTTP status code if the request was rejected. */
    readonly httpStatus?: number,
  ) {
    super(summarizeIssues(issues));
  }
}

/** Raised when parts of the model cannot be translated for the backend. */
export class ModelTranslationError extends Error {
  constructor(readonly issues: ModelValidationItem[]) {
    super(summarizeIssues(issues));
  }
}

/**
 * Returns a BackendJobFailedError if the status response of the low-code backend
 * reports a failed job, otherwise null. The backend puts RFC 7807 problem details
 * (title, detail) into `result` of a failed job.
 */
export function failedJobError(statusData: any): BackendJobFailedError | null {
  if (statusData?.status !== "failed") return null;
  return new BackendJobFailedError(failedJobIssues(statusData.result));
}

/**
 * Detects the language of an implementation from its code, null if the code does not tell.
 * Stored as `implementationLanguage` when the code is uploaded or entered in the field.
 */
export function detectImplementationLanguage(
  code: string | undefined,
): "qasm" | "python" | null {
  if (!code?.trim()) return null;
  if (/^\s*(OPENQASM\b|qreg\b|creg\b|qubit\b|include\s+")/m.test(code)) {
    return "qasm";
  }
  // the annotations are comments, but are also accepted without "#" at line start
  if (
    /#\s*@(input|output|property)\b|^\s*@(input|output|property)\b/m.test(code)
  )
    return "python";
  if (
    /^\s*(import\s+\w|from\s+[\w.]+\s+import\b|def\s+\w+\s*\(|class\s+\w+)/m.test(
      code,
    )
  ) {
    return "python";
  }
  return null;
}

// models from before the language was stored are detected from their code
export function implementationLanguage(node: Node): "openqasm" | "python" {
  const language =
    node.data.implementationLanguage ??
    node.data.language ??
    detectImplementationLanguage(node.data.implementation);
  return language === "python" ? "python" : "openqasm";
}

/** Python implementations cannot be transformed into OpenQASM, only into a workflow. */
export function isPythonImplementation(node: Node): boolean {
  return (
    Boolean(node.data?.implementation) &&
    implementationLanguage(node) === "python"
  );
}

/**
 * Translates the model into the request for the low-code backend, without sending it.
 *
 * @throws ModelTranslationError with all blocks and connections that cannot be translated
 */
export const buildCompileRequest = (
  metadata: any,
  rawNodes: Node[],
  rawEdges: Edge[],
  compilation_target: string,
  /** Algorithms of the domain profile for QUBO blocks, all if empty. */
  profileAlgorithms?: string[],
): CompileRequest => {
  // 1. Deep clone nodes to safely inject missing parentNodes based on visual geometry
  let nodes = rawNodes.map((n) => ({ ...n, data: { ...n.data } }));

  // --- GHOST EDGE SANITIZATION ---
  let edges = rawEdges.filter(
    (e) =>
      nodes.some((n) => n.id === e.source) &&
      nodes.some((n) => n.id === e.target),
  );
  // 2. Pre-processing pass: Auto-assign parentNode and scope by checking bounding boxes
  nodes.forEach((child) => {
    if (
      child.type === consts.IfElseNode ||
      child.type === consts.ControlStructureNode
    )
      return;

    const containers = nodes.filter(
      (n) =>
        n.type === consts.IfElseNode || n.type === consts.ControlStructureNode,
    );
    for (const container of containers) {
      const cx = container.positionAbsolute?.x ?? container.position?.x ?? 0;
      const cy = container.positionAbsolute?.y ?? container.position?.y ?? 0;
      const cw = container.width ?? 1100;
      const ch = container.height ?? 900;

      let nx = child.positionAbsolute?.x ?? child.position?.x ?? 0;
      let ny = child.positionAbsolute?.y ?? child.position?.y ?? 0;

      // We must add the container's absolute position to get the true screen coordinates.
      if (child.parentNode === container.id && !child.positionAbsolute) {
        nx += cx;
        ny += cy;
      }

      const nodeCenterY = ny + (child.height ?? 50) / 2;
      const nodeCenterX = nx + (child.width ?? 100) / 2;

      // If visually inside OR already parented by React Flow
      if (
        child.parentNode === container.id ||
        (nodeCenterX > cx &&
          nodeCenterX < cx + cw &&
          nodeCenterY > cy &&
          nodeCenterY < cy + ch)
      ) {
        child.parentNode = container.id;

        // Top half is Then ("if"), Bottom half is Else ("else") - ONLY FOR IF NODES
        if (container.type === consts.IfElseNode) {
          child.data.scope = nodeCenterY < cy + ch / 2 ? "if" : "else";
        }
        break;
      }
    }
  });
  ({ nodes, edges } = expandZeroControls(nodes, edges));

  function resolveRegisterSize(
    nodeId: string,
    visited = new Set<string>(),
  ): number {
    if (visited.has(nodeId)) return 3;
    visited.add(nodeId);

    const incomingEdge = edges.find((e) => e.target === nodeId);

    if (!incomingEdge) {
      const selfNode = nodes.find((n) => n.id === nodeId);
      if (selfNode?.data?.size) return parseInt(selfNode.data.size, 10);
      return 3;
    }

    const sourceNode = nodes.find((n) => n.id === incomingEdge.source);
    if (!sourceNode) return 3;

    if (sourceNode.data?.size) {
      return parseInt(sourceNode.data.size, 10);
    }

    return resolveRegisterSize(sourceNode.id, visited);
  }

  const issues: ModelValidationItem[] = [];
  const request = {
    metadata: {
      id: `flow-${Date.now()}`,
      ...metadata,
    },
    nodes: mapNodes(nodes.filter((x) => !x.parentNode)),
    edges: mapEdges(
      edges
        .filter((e) => !isNestedEdge(e))
        .filter((e) => {
          const targetNode = nodes.find((n) => n.id === e.target);
          if (
            targetNode &&
            (targetNode.type === consts.QAOANode ||
              targetNode.type === consts.VQENode ||
              targetNode.type === consts.QUBONode)
          ) {
            return false;
          }
          return true;
        }),
    ),
    compilation_target: compilation_target,
  } satisfies CompileRequest;
  if (issues.length > 0) throw new ModelTranslationError(issues);
  return request;

  /** Translates the items and collects the errors of those that cannot be translated. */
  function translate<T, R>(
    items: T[],
    mapItem: (item: T) => R,
    affectedNode: (item: T) => Node | undefined,
  ): R[] {
    return items.flatMap((item) => {
      try {
        return [mapItem(item)];
      } catch (error) {
        const node = affectedNode(item);
        const nodeId = node?.id ?? null;
        const description =
          error instanceof Error ? error.message : String(error);
        // a block and its connections can fail for the same reason
        if (
          !issues.some(
            (i) => i.nodeId === nodeId && i.description === description,
          )
        ) {
          issues.push({ nodeId, nodeType: node?.type ?? "flow", description });
        }
        return [];
      }
    });
  }

  function mapNodes(items: Node[]): BackendNode[] {
    return translate(items, mapNode, (node) => node);
  }

  function mapEdges(items: Edge[]): BackendEdge[] {
    return translate(items, mapEdge, (edge) =>
      nodes.find((n) => n.id === edge.source),
    );
  }

  /** Value of the data block connected to an input, undefined if there is none. */
  function connectedValue(
    nodeId: string,
    targetHandle: string,
  ): string | undefined {
    const inputEdge = edges.find(
      (e) => e.target === nodeId && e.targetHandle === targetHandle,
    );
    const value = nodes.find((n) => n.id === inputEdge?.source)?.data.value;
    if (!value) return undefined;
    return typeof value === "string" ? value : JSON.stringify(value);
  }

  /** Matrix connected to a QUBO block, throws if it is not valid. */
  function connectedQubo(nodeId: string): number[][] {
    return parseQubo(connectedValue(nodeId, quboHandle(nodeId)) ?? "");
  }

  function mapNode(node: Node): BackendNode {
    // custom operators implemented by an API become a service task in the workflow
    if (isApiConnectorNode(node)) {
      return {
        id: node.id,
        type: "api-connector",
        label: node.data.label,
        ...toBackendApiConnector(
          normalizeApiConnector(node.data.apiConnector),
          getPayloadEntries(node, nodes, edges),
        ),
      };
    }

    if (node.data.implementation) {
      const language = implementationLanguage(node);
      const isPython = language === "python";
      const requirements = String(node.data.requirements ?? "").trim();
      const environment = String(node.data.environment ?? "").trim();
      // editable nodes store their property values by name (other nodes as list)
      const propertyValues =
        node.data.propertyValues && !Array.isArray(node.data.propertyValues)
          ? node.data.propertyValues
          : {};
      return {
        id: node.id,
        type: "implementation",
        label: node.data.label,
        implementation: node.data.implementation,
        language,
        // pip requirements of a python implementation (uploaded or entered)
        ...(isPython && requirements ? { requirements } : {}),
        // environment variables of the service container (.env lines)
        ...(isPython && environment ? { environment } : {}),
        // values of the @property variables, the others become workflow variables
        ...(isPython && Object.keys(propertyValues).length > 0
          ? { propertyValues }
          : {}),
      };
    }

    switch (node.type) {
      // Boundary Nodes
      case consts.EditableNode:
        return {
          id: node.id,
          type: "editableNode",
          label: node.data.label, // optional
          propertyValues: node.data.propertyValues || {}, // numeric/string/date/etc.
          mapping: node.data.mapping || [], // input-output mapping
          isDataType: node.data.isDataType || "false", // true if it is a data type node, false if it is a operator node
        };

      case consts.StatePreparationNode:
        switch (node.data.label) {
          case "Encode Value": {
            const encoding = map(ENCODINGS, node.data.encodingType);
            return {
              id: node.id,
              type: "encode",
              encoding,
              maxError: maxErrorForBackend(node.data),
              ...(encoding === "matrix"
                ? { time: timeForBackend(node.data) }
                : {}),
            };
          }

          case "Basis Encoding":
            return {
              id: node.id,
              type: "encode",
              encoding: "basis",
              maxError: maxErrorForBackend(node.data),
            };
          case "Angle Encoding":
            return {
              id: node.id,
              type: "encode",
              encoding: "angle",
            };
          case "Amplitude Encoding":
            return {
              id: node.id,
              type: "encode",
              encoding: "amplitude",
              maxError: maxErrorForBackend(node.data),
            };
          case "Matrix Encoding":
            return {
              id: node.id,
              type: "encode",
              encoding: "matrix",
              time: timeForBackend(node.data),
            };
          case "Schmidt Decomposition":
            return {
              id: node.id,
              type: "encode",
              encoding: "schmidt",
              maxError: maxErrorForBackend(node.data),
            };

          case "Prepare State":
            return {
              id: node.id,
              type: "prepare",
              quantumState: map(
                {
                  "Bell State φ+": "ϕ+",
                  "Bell State φ-": "ϕ-",
                  "Bell State ψ+": "ψ+",
                  "Bell State ψ-": "ψ-",
                  "Custom State": "custom",
                  GHZ: "ghz",
                  "Uniform Superposition": "uniform",
                  "W-State": "w",
                },
                node.data.quantumStateName,
              ),
              size: parseInt(node.data.size, 10),
            };
        }
        break;

      case consts.SplitterNode:
        return {
          id: node.id,
          type: "splitter",
          numberOutputs: node.data.numberOutputs,
        };
      case consts.MergerNode:
        return {
          id: node.id,
          type: "merger",
          numberInputs: node.data.numberInputs,
        };
      case consts.MeasurementNode:
        return {
          id: node.id,
          type: "measure",
          basis: String(node.data.basis ?? "").trim() || "Z",
          indices:
            (node.data.indices || null)
              ?.split(",")
              .map((x) => parseInt(x, 10)) ?? [],
        };

      // Circuit Blocks
      case consts.GateNode:
        if (
          node.data.label === "Qubit" ||
          node.data.label === "Qubit Circuit"
        ) {
          return {
            id: node.id,
            type: "qubit",
          };
        }
        if (node.data.label === "CU") {
          const matrixError = cuMatrixFormatError(node.data.matrix);
          if (matrixError) throw new Error(`CU gate: ${matrixError}`);
          return {
            id: node.id,
            type: "controlled-u",
            controlValue: Number(node.data.controlValue),
            matrix: JSON.parse(node.data.matrix),
          };
        } else if (consts.u_gate_parameters[node.data.label]) {
          // u2/u3 take several angles (stored comma separated); the backend
          // expects them as an ordered `parameters` list.
          const label = node.data.label;
          const expected = consts.u_gate_parameters[label].length;
          const parameters = String(node.data.parameter ?? "0")
            .split(",")
            .map(parseAngle);
          if (parameters.length !== expected) {
            throw new Error(
              `${label} expects ${expected} parameter(s), but got "${node.data.parameter}"`,
            );
          }
          return {
            id: node.id,
            type: "gate-with-param",
            gate: map(
              { "U1(λ)": "u1", "U2(φ,λ)": "u2", "U3(θ,φ,λ)": "u3" },
              label,
            ),
            parameters,
          };
        } else if (
          [
            "RX(θ)",
            "RY(θ)",
            "RZ(θ)",
            "P(λ)",
            "CP(λ)",
            "CRX(θ)",
            "CRY(θ)",
            "CRZ(θ)",
          ].includes(node.data.label)
        ) {
          return {
            id: node.id,
            type: "gate-with-param",
            gate: map(
              {
                "RX(θ)": "rx",
                "RY(θ)": "ry",
                "RZ(θ)": "rz",
                "P(λ)": "p",
                "CP(λ)": "cp",
                "CRX(θ)": "crx",
                "CRY(θ)": "cry",
                "CRZ(θ)": "crz",
              },
              node.data.label,
            ),
            parameter: gateAngleInRadians(node.data),
          };
        } else {
          return {
            id: node.id,
            type: "gate",
            gate: map(
              {
                CNOT: "cnot",
                Toffoli: "toffoli",
                CSWAP: "cswap",
                H: "h",
                T: "t",
                X: "x",
                Y: "y",
                Z: "z",
                S: "s",
                SX: "sx",
                SDG: "sdg",
                "S†": "sdg",
                TDG: "tdg",
                "T†": "tdg",
                // identity gate; support in the leqo backend is pending
                I: "id",
                Identity: "id",
                CZ: "cz",
                CY: "cy",
                CH: "ch",
                SWAP: "swap",
              },
              node.data.label,
            ),
          };
        }

      // Data Types
      case consts.DataTypeNode:
        // Compare case-insensitively: node.data.dataType may arrive
        // (Neuanlage vs. Duplizieren via contextMenu.tsx normalizeNodeTypes)
        // in different casings depending on its origin (e.g. "Number" vs "number").
        switch (String(node.data.dataType).toLowerCase()) {
          case "int":
          case "number": {
            const numValue = Number(node.data.value);
            return {
              id: node.id,
              type: Number.isInteger(numValue) ? "int" : "float",
              value: numValue,
            };
          }

          case "boolean":
            return {
              id: node.id,
              type: "bool",
              value: node.data.value === "true",
            };

          case "bit":
            return {
              id: node.id,
              type: "bit",
              value: node.data.value === "1" ? 1 : 0,
            };

          case "string":
            return {
              id: node.id,
              type: "string",
              value: node.data.value,
            };

          case "file":
            return {
              id: node.id,
              type: "file",
              value: node.data.value,
            };

          case "array": {
            const val = node.data.value;
            let parsedValue = val;

            if (typeof val === "string") {
              try {
                parsedValue = JSON.parse(val);
              } catch {
                parsedValue = val.replace(/[[\]]/g, "").split(",").map(Number);
              }
            }

            const flattenArray = (arr: any[]): any[] =>
              arr.reduce(
                (acc, v) => acc.concat(Array.isArray(v) ? flattenArray(v) : v),
                [],
              );

            if (Array.isArray(parsedValue)) {
              parsedValue = flattenArray(parsedValue);
            }

            return {
              id: node.id,
              type: "array",
              values: parsedValue,
            };
          }
        }
        break;

      case consts.AncillaNode:
        return {
          id: node.id,
          type: "ancilla",
          size: parseInt(node.data.size),
        };

      // Operators
      case consts.OperatorNode:
        if (node.data.operator === "INVERT") {
          return {
            id: node.id,
            type: "operator",
            operator: "~",
          };
        }
        return {
          id: node.id,
          type: "operator",
          operator: normalizeOperator(node.data.operator),
        };
      case consts.ClassicalOutputOperationNode:
        return {
          id: node.id,
          type: "operator",
          operator: node.data.operator || node.data.minmax,
        };

      case consts.QubitNode:
        return {
          id: node.id,
          type: "qubit",
          size: node.data.size,
        };

      case consts.QFTNode:
      case consts.InverseQFTNode:
        return {
          id: node.id,
          type: "qft",
          inverse: node.type === consts.InverseQFTNode,
          //size: node.data.numberOutputs
        };

      case consts.MCMTGateNode:
        return {
          id: node.id,
          type: "mcmt-gate",
          baseGate: (node.data.baseGate || "x")
            .replace(/\(.*\)/, "")
            .toLowerCase(),
          numControls: parseInt(node.data.numControls) || 1,
          numTargets: parseInt(node.data.numTargets) || 1,
          parameter:
            node.data.parameter !== "" && node.data.parameter != null
              ? parseFloat(node.data.parameter)
              : null,
        };

      case consts.QAOANode: {
        return {
          id: node.id,
          type: "qaoa",
          p: Number(node.data.p) || 1,
          problem: node.data.problem || "MaxCut",
          optimizer: node.data.optimizer || "COBYLA",
          edges:
            connectedValue(node.id, `classicalHandleQAOAInput0${node.id}`) ??
            "[]",
          gamma: String(node.data.gamma || ""),
          beta: String(node.data.beta || ""),
          maxIterations: node.data.maxIterations ?? null,
          outputIdentifier: node.data.outputIdentifier || "qaoa_reg",
        };
      }

      case consts.VQENode: {
        const parameters =
          connectedValue(node.id, `classicalHandleVQEInput0${node.id}`) ?? "";
        return {
          id: node.id,
          type: "vqe",
          ...(isHamiltonian(node.data)
            ? {
                problem: "Hamiltonian",
                observable: coefficientsFirst(node.data.observable ?? "Z0Z1"),
                numQubits: Number(node.data.numQubits) || 2,
              }
            : {
                problem: node.data.problem,
                edges:
                  connectedValue(
                    node.id,
                    `classicalHandleVQEInput1${node.id}`,
                  ) ?? "",
              }),
          ansatz: node.data.ansatz || "HardwareEfficient",
          layers: Number(node.data.layers) || 1,
          parameters: parameters.replace(/[[\]]/g, ""),
          optimizer: node.data.optimizer || "NELDER_MEAD",
          maxIterations: node.data.maxIterations ?? null,
          outputIdentifier: node.data.outputIdentifier || "vqe_reg",
        };
      }

      case consts.QUBONode: {
        const settings = {
          id: node.id,
          qubo: JSON.stringify(connectedQubo(node.id)),
          goal: node.data.goal || "minimize",
          optimizer: node.data.optimizer || "COBYLA",
          maxIterations: node.data.maxIterations ?? null,
          outputIdentifier: node.data.outputIdentifier || "qubo_reg",
        };
        const layers = Number(node.data.layers) || 1;
        switch (node.data.algorithm) {
          case "QAOA":
            return {
              ...settings,
              type: "qaoa",
              problem: "QUBO",
              p: layers,
              edges: "",
              gamma: "",
              beta: "",
            };
          case "VQE":
            return {
              ...settings,
              type: "vqe",
              problem: "QUBO",
              ansatz: "HardwareEfficient",
              layers,
              parameters: "",
            };
          default:
            return {
              ...settings,
              type: "qubo",
              algorithms: selectableAlgorithms(profileAlgorithms),
              runOn: node.data.runOn || "simulator",
            };
        }
      }

      case consts.ControlStructureNode: {
        // a number is the count of iterations, anything else (e.g. "a>=1") a loop
        // condition, which the backend supports in workflows
        const condition = String(node.data?.condition ?? "").trim() || "1";
        const isIterationCount = /^\d+$/.test(condition);
        if (isZeroIterations(condition)) {
          throw new Error("Repeat must run at least once, but the number is 0");
        }
        return {
          id: node.id,
          type: "repeat",
          ...(isIterationCount
            ? { iterations: parseInt(condition, 10) }
            : { condition }),
          block: {
            nodes: mapNodes(
              nodes.filter((x) => x.parentNode === node.id),
            ) as any,
            edges: mapEdges(edges.filter((x) => isEdgeWithin(x, node.id))),
          },
        };
      }

      case consts.IfElseNode: {
        const childNodes = nodes.filter((x) => x.parentNode === node.id);
        const thenNodes = childNodes.filter((n) => n.data.scope === "if");
        const elseNodes = childNodes.filter((n) => n.data.scope === "else");

        const thenNodeIds = new Set(thenNodes.map((n) => n.id));
        const elseNodeIds = new Set(elseNodes.map((n) => n.id));
        return {
          id: node.id,
          type: "if-then-else",
          condition: node.data?.condition || "true",
          thenBlock: {
            nodes: mapNodes(thenNodes) as any,
            edges: mapEdges(
              edges.filter(
                (e) =>
                  e.source &&
                  e.target &&
                  (thenNodeIds.has(e.source) || thenNodeIds.has(e.target)),
              ),
            ),
          },
          elseBlock: {
            nodes: mapNodes(elseNodes) as any,
            edges: mapEdges(
              edges.filter(
                (e) =>
                  e.source &&
                  e.target &&
                  (elseNodeIds.has(e.source) || elseNodeIds.has(e.target)),
              ),
            ),
          },
        };
      }
      case "deutsch-jozsa":
        return {
          id: node.id,
          type: "deutsch-jozsa",
          numQubits: node.data.numQubits ?? 3,
          oracleType: node.data.oracleType ?? "balanced",
          balancedMask: node.data.balancedMask ?? 5,
          constantValue: node.data.constantValue ?? 0,
        } as any;
      case consts.UniversalOracleNode:
        return {
          id: node.id,
          type: "universal-oracle",
          numQubits: resolveRegisterSize(node.id),
          targetStates: node.data.targetStates
            ? node.data.targetStates
                .split(",")
                .map((x: string) => parseInt(x.trim(), 10))
                .filter((n: number) => !isNaN(n))
            : [],
          mode: node.data.mode || "phase",
        } as any;
      case consts.GroverDiffuserNode:
        return {
          id: node.id,
          type: "grover-diffuser",
          numQubits: resolveRegisterSize(node.id),
        } as any;
      case consts.GroverNode:
        return {
          id: node.id,
          type: "grover",
          numQubits: node.data.numQubits || 3,
          targetStates: "" + node.data.targetStates,
          numIterations: node.data.numIterations || "",
        } as any;

      case consts.PluginNode: {
        const basePluginName = node.data.pluginName;
        const algo = node.data.clusteringAlgorithm;
        const variant = node.data.variant;
        const algorithm = node.data.algorithm;
        const method = node.data.method;
        const metric = node.data.metric;
        const minSteepness = node.data.minSteepness;
        const maxDistance = node.data.maxDistance;
        const minkowskiPValue = node.data.minkowskiPValue;
        const initEnum = node.data.initializationMethod;
        let effectivePluginName = basePluginName;
        if (
          algo &&
          algo !== "k-means" &&
          (basePluginName === "classical-k-means" ||
            basePluginName === "quantum-k-means")
        ) {
          const prefix =
            basePluginName === "classical-k-means" ? "classical" : "quantum";
          effectivePluginName = `${prefix}-${algo}`;
        }
        return {
          id: node.id,
          type: "plugin",
          pluginIdentifier: node.data.pluginIdentifier,
          pluginName: effectivePluginName,
          clusteringAlgorithm: algo,
          variant: variant,
          initEnum: initEnum,
          metricEnum: metric,
          methodEnum: method,
          maxEpsilon: maxDistance,
          algorithmEnum: algorithm,
          minkowskiP: minkowskiPValue,
          xi: minSteepness,
          inputs:
            node.data.dataInputs?.map((input: any) => ({
              parameter: input.parameter,
              dataType: input.data_type,
              contentType: input.content_type,
              required: input.required,
            })) || [],
          outputs:
            node.data.dataOutputs?.map((output: any, index: number) => ({
              name: output.name || `output_${index}`,
              dataType: output.data_type,
              contentType: output.content_type,
              required: output.required,
            })) || [],
        };
      }
    }
    throw new Error(
      `"${node.data.label ?? node.type}" cannot be transformed without an implementation.`,
    );
  }

  function isNestedEdge(edge: Edge): boolean {
    const sourceNode = nodes.find((n) => n.id === edge.source);
    const targetNode = nodes.find((n) => n.id === edge.target);
    return !!(sourceNode?.parentNode || targetNode?.parentNode);
  }

  function isEdgeWithin(edge: Edge, parentNode: string): boolean {
    if (!edge.source || !edge.target)
      throw new Error("No source or target nodes");

    const sourceNode = nodes.find((n) => n.id === edge.source);
    const targetNode = nodes.find((n) => n.id === edge.target);
    if (sourceNode?.parentNode === parentNode) return true;

    return targetNode?.parentNode === parentNode;
  }

  function getHandleIndex(
    nodeId: string,
    handleType: "source" | "target",
    handleId?: string,
  ): number {
    if (!handleId) throw new Error(`No handle id for node ${nodeId}`);

    let extractedIndex = -1;

    // PRIORITY 1: handle IDs always end with "<index><nodeId>" (e.g. "...Output0qubit-1").
    // Extract the digits immediately preceding the known nodeId suffix. This must take
    // priority over the generic "-<number>$" check below, because node IDs themselves can
    // end in "-<digit>" (e.g. "qubit-1", "gate-h0"), which would otherwise be misread as
    // the handle index instead of the actual index digit before the nodeId.
    if (handleId.endsWith(nodeId)) {
      const prefix = handleId.slice(0, handleId.length - nodeId.length);
      const prefixMatch = prefix.match(/(\d+)$/);
      if (prefixMatch) {
        extractedIndex = parseInt(prefixMatch[1], 10);
      }
    }

    // PRIORITY 2 (fallback): generic pattern to check if handleId ends with -<number>
    if (extractedIndex === -1) {
      const endsWithIndexPattern = /-(\d+)$/;
      const indexMatch = handleId.match(endsWithIndexPattern);
      if (indexMatch) {
        extractedIndex = parseInt(indexMatch[1], 10);
      }
    }

    if (extractedIndex === -1) {
      throw new Error(
        `Could not extract handle index from ${handleType} handleId: ${handleId}`,
      );
    }

    // --- PREVENT PORT COLLISIONS FOR CONTAINERS ---
    const parentNode = nodes.find((n) => n.id === nodeId);
    if (
      parentNode &&
      (parentNode.type === consts.IfElseNode ||
        parentNode.type === consts.ControlStructureNode)
    ) {
      if (handleId.toLowerCase().includes("quantum")) {
        const numClassical = parentNode.data.numberClassicalInputs || 1;
        extractedIndex += numClassical;
      }
    }

    return extractedIndex;
  }

  function mapEdge(edge: Edge): BackendEdge {
    const sourceNode = nodes.find((n) => n.id === edge.source);
    if (!sourceNode) {
      throw new Error(`Source node ${edge.source} not found`);
    }
    // Extract the output index from the handleId
    const outputIndex = getHandleIndex(
      edge.source,
      "source",
      edge.sourceHandle,
    );
    console.log(outputIndex);

    let output = sourceNode.data.outputs?.[outputIndex];

    // If not found, fallback to connected inputs (nested scenario)
    if (!output) {
      console.log(edge);
      console.log(sourceNode.data.inputs);
      const inputConnection = sourceNode.data.inputs?.find(
        // The inputs array can hold entries for SEVERAL different nodes, not just for
        // sourceNode itself. So first check with endsWith whether the targetHandle
        // belongs to sourceNode at all before calling getHandleIndex; otherwise
        // getHandleIndex throws on entries belonging to other nodes, even though
        // .find() should simply skip them.
        (i: any) =>
          i.targetHandle?.endsWith(sourceNode.id) &&
          getHandleIndex(sourceNode.id, "target", i.targetHandle) ===
            outputIndex,
      );
      console.log(inputConnection);
      if (inputConnection) {
        const inputNode = nodes.find((n) => n.id === inputConnection.id);

        output = {
          identifier:
            inputConnection.outputIdentifier ||
            inputNode?.data.outputIdentifier ||
            null,
          size: inputNode?.data.size ? parseInt(inputNode.data.size, 10) : 1,
        };
      } else {
        return {
          source: [
            edge.source,
            getHandleIndex(edge.source, "source", edge.sourceHandle),
          ],
          target: [
            edge.target,
            getHandleIndex(edge.target, "target", edge.targetHandle),
          ],
          identifier: output?.identifier,
          size: output?.size,
        };
      }
    }

    if (sourceNode.type === consts.QAOANode) {
      try {
        const edgesString =
          connectedValue(
            sourceNode.id,
            `classicalHandleQAOAInput0${sourceNode.id}`,
          ) ??
          (sourceNode.data.edges || "[]");
        const numQubits = graphQubits(
          `[${edgesString}]`,
          sourceNode.data.problem,
        );
        if (numQubits !== null) {
          output = output
            ? { ...output, size: numQubits }
            : {
                size: numQubits,
                identifier: sourceNode.data.outputIdentifier || "qaoa_reg",
              };
        }
      } catch (e) {
        console.warn("Failed to compute QAOA edge size", e);
      }
    }

    if (sourceNode.type === consts.VQENode) {
      try {
        const { data } = sourceNode;
        const edgesString = connectedValue(
          sourceNode.id,
          `classicalHandleVQEInput1${sourceNode.id}`,
        );
        const size = isHamiltonian(data)
          ? Number(data.numQubits) || 2
          : graphQubits(`[${edgesString ?? ""}]`, data.problem);
        output = { identifier: data.outputIdentifier, ...output, size };
      } catch (e) {
        console.warn("Failed to compute VQE edge size", e);
      }
    }

    if (sourceNode.type === consts.QUBONode) {
      output = {
        ...output,
        identifier: output.identifier || "qubo_reg",
        size: connectedQubo(sourceNode.id).length,
      };
    }

    const parsedSize = parseInt(output?.size, 10);

    // Generate a fallback identifier when the user did not provide a name. This is only
    // relevant for classical operator nodes (arithmetic/bitwise/comparison/min&max);
    // quantum gates such as H or CNOT neither need nor expect an artificial identifier
    // here, because identifier is not used for disambiguation there.
    const isClassicalOperatorNode =
      sourceNode.type === consts.ClassicalOperatorNode;

    const getDefaultIdentifier = (): string => {
      const OPERATOR_NAME_MAP: Record<string, string> = {
        "+": "sum",
        "-": "diff",
        "*": "product",
        "/": "quotient",
        "**": "power",
        "|": "or",
        "&": "and",
        "^": "xor",
        "~": "invert",
        "<": "lt",
        ">": "gt",
        "<=": "lte",
        ">=": "gte",
        "==": "eq",
        "!=": "neq",
        min: "min",
        max: "max",
      };
      const opName =
        OPERATOR_NAME_MAP[normalizeOperator(sourceNode.data?.operator)] ??
        "result";
      // append the full node ID, not a shortened one, to avoid collisions between similar IDs
      return `${opName}_out_${sourceNode.id}`;
    };

    const identifier =
      output.identifier && output.identifier.trim() !== ""
        ? output.identifier
        : isClassicalOperatorNode
          ? getDefaultIdentifier()
          : output.identifier;

    return {
      source: [
        edge.source,
        getHandleIndex(edge.source, "source", edge.sourceHandle),
      ],
      target: [
        edge.target,
        getHandleIndex(edge.target, "target", edge.targetHandle),
      ],
      identifier: identifier,
      size: Number.isNaN(parsedSize) ? null : parsedSize,
    };
  }
};

/**
 * Sends the model to the low-code backend.
 *
 * @throws BackendJobFailedError if the backend rejects the request
 */
export const startCompile = async (
  baseUrl: string,
  metadata: any,
  rawNodes: Node[],
  rawEdges: Edge[],
  compilation_target: string,
  /** Algorithms of the domain profile for QUBO blocks, all if empty. */
  profileAlgorithms?: string[],
): Promise<Response> => {
  const request = buildCompileRequest(
    metadata,
    rawNodes,
    rawEdges,
    compilation_target,
    profileAlgorithms,
  );

  const response = await fetch(new URL("/compile", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  }).catch(() => {
    throw new Error(`No answer from the backend at ${baseUrl}. Is it running?`);
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    console.error("Backend rejected the request:", response.status, body);
    throw new BackendJobFailedError(
      rejectedRequestIssues(response.status, body, request),
      response.status,
    );
  }
  return response;
};

/**
 * Backend encoding of an "Encode Value" node. The block stores the
 * encoding type as "Matrix Encoding", older models the lowercase "matrix".
 */
const ENCODINGS = {
  "Amplitude Encoding": "amplitude",
  "Angle Encoding": "angle",
  "Basis Encoding": "basis",
  "Custom Encoding": "custom",
  "Matrix Encoding": "matrix",
  "Schmidt Decomposition": "schmidt",
  amplitude: "amplitude",
  angle: "angle",
  basis: "basis",
  custom: "custom",
  matrix: "matrix",
  schmidt: "schmidt",
} as const;

export function cuMatrixFormatError(text: unknown): string | null {
  const example = "e.g. [[0, 1], [1, 0]]";
  if (typeof text !== "string" || !text.trim()) {
    return `enter a matrix, ${example}`;
  }
  let matrix: unknown;
  try {
    matrix = JSON.parse(text);
  } catch {
    return `the matrix must be a list of rows, ${example}`;
  }
  if (!Array.isArray(matrix)) {
    return `the matrix must be a list of rows, ${example}`;
  }
  const size = matrix.length;
  const isSquare =
    size > 0 &&
    matrix.every((row) => Array.isArray(row) && row.length === size);
  if (!isSquare) return `the matrix must be square, ${example}`;
  if (!matrix.flat().every((x) => typeof x === "number")) {
    return "the matrix may only contain real numbers, complex entries are not supported yet";
  }
  return null;
}

/** Checks the measurement basis: one letter for all qubits or one per index. */
export function measurementBasisError(
  basis: unknown,
  indices: unknown,
): string | null {
  const letters = String(basis ?? "").trim();
  if (!letters) return null;
  if (!/^[IXYZ]+$/i.test(letters))
    return "the basis may only contain X, Y and Z";
  const indexText = String(indices ?? "").trim();
  if (
    letters.length > 1 &&
    indexText &&
    indexText.split(",").length !== letters.length
  ) {
    return "enter one basis for all qubits or one per index";
  }
  return null;
}

// A Repeat condition that is a plain number counts iterations, the backend needs at least 1.
export function isZeroIterations(condition: unknown): boolean {
  const text = String(condition ?? "").trim();
  return /^\d+$/.test(text) && parseInt(text, 10) === 0;
}

/** Evaluates an angle in radians such as "0.5", "pi/2" or "-3*π/4". */
function parseAngle(value: string): number {
  const result = evaluateAngle(value);
  if (result === null) {
    throw new Error(`Invalid gate parameter "${value}"`);
  }
  return result;
}

function map<const T extends Record<string, any>, K extends keyof T>(
  map: T,
  value: K,
): T[keyof T] {
  if (Object.hasOwn(map, value)) return map[value];

  throw new Error(`Invalid value "${String(value)}"`);
}
