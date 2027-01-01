import { expect, test } from "vitest";
import { buildCompileRequest } from "@/backend";
import { pluginPorts } from "./nodeSpecs";
import {
  PLUGIN_SETTINGS,
  parseSetting,
  visibleSettings,
} from "./pluginSettings";

const SVM = "Support Vector Machine";
const keys = (kernelEnum?: string) =>
  visibleSettings(SVM, kernelEnum ? { kernelEnum } : undefined).map(
    (setting) => setting.key,
  );
const svmSetting = (key: string) =>
  PLUGIN_SETTINGS[SVM].find((setting) => setting.key === key)!;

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

test.each([
  [undefined, []],
  ["rbf", []],
  ["poly", ["degree"]],
])("the kernel %s has the further settings %j", (kernel, further) => {
  expect(keys(kernel)).toEqual(["kernelEnum", "regularizationC", ...further]);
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
])("%s with the text %j is stored as %j", (key, text, value) => {
  expect(parseSetting(svmSetting(key), text)).toBe(value);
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
