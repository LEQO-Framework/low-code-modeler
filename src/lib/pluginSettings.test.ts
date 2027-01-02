import { expect, test } from "vitest";
import { buildCompileRequest } from "@/backend";
import { pluginPorts } from "./nodeSpecs";
import {
  PLUGIN_SETTINGS,
  parseSetting,
  visibleSettings,
} from "./pluginSettings";

const SVM = "Support Vector Machine";
const QUANTUM_SVM = "Quantum Support Vector Machine";
const keys = (pluginName: string, kernelEnum?: string) =>
  visibleSettings(pluginName, kernelEnum ? { kernelEnum } : undefined).map(
    (setting) => setting.key,
  );

const requestNode = (data: Record<string, unknown>) => {
  const block: any = {
    id: "ml",
    type: "pluginNode",
    position: { x: 0, y: 0 },
    data: { ...pluginPorts(String(data.pluginName)), ...data },
  };
  const request: any = buildCompileRequest({}, [block], [], "workflow");
  return JSON.parse(JSON.stringify(request.nodes[0]));
};

const allSettings = Object.values(PLUGIN_SETTINGS).flat();
test.each(allSettings)("the default of $key is valid", (setting) => {
  const { options, default: value } = setting;
  if (options) expect(options.map((o) => o.value)).toContain(value);
  expect(parseSetting(setting, String(value))).toBe(value);
});

const QUANTUM = ["backend", "reps", "shots"];
test.each([
  [SVM, undefined, []],
  [SVM, "rbf", []],
  [SVM, "poly", ["degree"]],
  [QUANTUM_SVM, undefined, ["dataMapsEnum", "entanglementPattern", ...QUANTUM]],
  [QUANTUM_SVM, "z_kernel", ["dataMapsEnum", ...QUANTUM]],
  [
    QUANTUM_SVM,
    "pauli_kernel",
    ["dataMapsEnum", "entanglementPattern", "paulis", ...QUANTUM],
  ],
])(
  "%s with the kernel %s has the further settings %j",
  (name, kernel, more) => {
    expect(keys(name, kernel)).toEqual([
      "kernelEnum",
      "regularizationC",
      ...more,
    ]);
  },
);

test("only the quantum block offers quantum kernels", () => {
  const kernels = (pluginName: string) =>
    PLUGIN_SETTINGS[pluginName][0].options?.map((option) => option.value);
  expect(kernels(SVM)).toEqual(["rbf", "linear", "poly", "sigmoid"]);
  expect(kernels(QUANTUM_SVM)).toEqual([
    "z_kernel",
    "zz_kernel",
    "pauli_kernel",
  ]);
});

test.each([
  ["regularizationC", "0.5", 0.5],
  ["regularizationC", "0", undefined],
  ["regularizationC", "0.", undefined],
  ["regularizationC", "-1", undefined],
  ["degree", "2", 2],
  ["degree", "0", undefined],
  ["degree", "1.5", undefined],
  ["degree", "", undefined],
  ["paulis", "Z, XX", "Z, XX"],
  ["paulis", "Z,", undefined],
  ["paulis", "A", undefined],
])("%s with the text %j is stored as %j", (key, text, value) => {
  const setting = allSettings.find((setting) => setting.key === key)!;
  expect(parseSetting(setting, text)).toBe(value);
});

test("the request contains the stored settings and the test labels", () => {
  const parameters = { kernelEnum: "linear", regularizationC: 0.5 };
  const node = requestNode({ pluginName: SVM, parameters });
  expect(node).toMatchObject({ type: "plugin", pluginName: SVM, parameters });
  expect(node.inputs).toContainEqual({
    parameter: "testLabelsUrl",
    dataType: "entity/label",
    contentType: ["application/json", "text/csv"],
    required: true,
  });
});

test.each([SVM, "Classical Clustering"])(
  "%s without stored settings sends none",
  (pluginName) => {
    expect(requestNode({ pluginName })).not.toHaveProperty("parameters");
  },
);

// without a kernel, the backend would use a classical one
test.each([
  [undefined, { kernelEnum: "zz_kernel" }],
  [{ shots: 100 }, { kernelEnum: "zz_kernel", shots: 100 }],
  [{ kernelEnum: "z_kernel" }, { kernelEnum: "z_kernel" }],
])("the quantum block with the settings %j sends %j", (stored, parameters) => {
  const node = requestNode({ pluginName: QUANTUM_SVM, parameters: stored });
  expect(node.pluginName).toBe(SVM);
  expect(node.parameters).toEqual(parameters);
});
