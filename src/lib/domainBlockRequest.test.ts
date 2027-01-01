import type { Node } from "reactflow";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { buildCompileRequest } from "../backend";
import * as consts from "../constants";

beforeEach(() => {
  vi.spyOn(console, "log").mockReturnValue(undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const compile = (data: Record<string, unknown>) =>
  buildCompileRequest(
    {},
    [
      {
        id: "n",
        type: consts.EditableNode,
        position: { x: 0, y: 0 },
        data: { label: "Block", inputs: [], outputs: [], ...data },
      } as Node,
    ],
    [],
    "workflow",
  ).nodes[0];

const dataType = (
  literalType: string,
  type: string,
  value: string | undefined,
) =>
  compile({
    isDataType: true,
    literalType,
    properties: [{ name: "Value", type }],
    propertyValues: { Value: value },
  });

test("compiles data types to numbers", () => {
  expect(dataType("int", "int", "1000")).toMatchObject({
    type: "int",
    value: 1000,
  });
  expect(dataType("float", "float", "0.001")).toMatchObject({
    type: "float",
    value: 0.001,
  });
});

test.each([
  ["int", "256", 256],
  ["Number", "0.5", 0.5],
  ["float", "abc", "abc"],
  ["int", undefined, ""],
  ["boolean", "True", true],
  ["String", " d1.npz ", "d1.npz"],
])("writes a %s property with the value %j as JSON", (type, value, expected) => {
  const literal = dataType("json", type, value) as { value: string };
  expect(JSON.parse(literal.value)).toEqual({ Value: expected });
});

test("keeps data types without a literal as blocks", () => {
  expect(compile({ isDataType: true })).toMatchObject({ type: "editableNode" });
});

test("sends files only with python implementations", () => {
  const files = { "d1.npz": "AAAA" };
  const implementation = "# @output y\ny = 1";
  const python = { implementation, implementationLanguage: "python" };
  expect(compile({ ...python, files })).toMatchObject({
    type: "implementation",
    language: "python",
    files,
  });
  expect(compile({ ...python, files: {} })).not.toHaveProperty("files");
  expect(
    compile({ ...python, implementationLanguage: "openqasm", files }),
  ).not.toHaveProperty("files");
});
