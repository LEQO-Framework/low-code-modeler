/** One setting of a machine learning block, sent in the `parameters` of the request. */
export interface PluginSetting {
  /** Name of the field in the form of the QHAna plugin. */
  key: string;
  label: string;
  /** Shown if nothing is stored, the same value as the default of the backend. */
  default: string | number;
  /** The values of a dropdown, all other settings are text fields. */
  options?: { value: string; label: string }[];
  /** What can be entered in a text field. */
  pattern?: RegExp;
  /** Only shown if the kernel has one of these values. */
  kernels?: string[];
}

const COUNT = /^[1-9]\d*$/;
/** A decimal number greater than 0. */
const POSITIVE = /^(?=.*[1-9])\d+(\.\d+)?$/;

export const PLUGIN_SETTINGS: Record<string, PluginSetting[]> = {
  "Support Vector Machine": [
    {
      key: "kernelEnum",
      label: "Kernel:",
      default: "rbf",
      options: [
        { value: "rbf", label: "Radial Basis Function" },
        { value: "linear", label: "Linear" },
        { value: "poly", label: "Polynomial" },
        { value: "sigmoid", label: "Sigmoid" },
      ],
    },
    {
      key: "regularizationC",
      label: "Regularization C:",
      default: 1,
      pattern: POSITIVE,
    },
    {
      key: "degree",
      label: "Degree:",
      default: 3,
      pattern: COUNT,
      kernels: ["poly"],
    },
  ],
};

/** The settings to show for the selected kernel. */
export function visibleSettings(
  pluginName: string,
  parameters: Record<string, unknown> = {},
): PluginSetting[] {
  const settings = PLUGIN_SETTINGS[pluginName] ?? [];
  const kernel =
    parameters.kernelEnum ??
    settings.find((setting) => setting.key === "kernelEnum")?.default;
  return settings.filter(
    ({ kernels }) => !kernels || kernels.includes(String(kernel)),
  );
}

/** The value to store for an entered text, undefined if the text is not valid. */
export function parseSetting(setting: PluginSetting, text: string) {
  if (setting.options) return text;
  if (!setting.pattern?.test(text)) return undefined;
  return typeof setting.default === "number" ? Number(text) : text;
}
