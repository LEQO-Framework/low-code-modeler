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
  /** Shown in the "Advanced" section. */
  advanced?: boolean;
  /** Only shown if the kernel has one of these values. */
  kernels?: string[];
  /** Also sent if nothing is stored, because the backend has another default. */
  alwaysSent?: boolean;
}

const COUNT = /^[1-9]\d*$/;
/** A decimal number greater than 0. */
const POSITIVE = /^(?=.*[1-9])\d+(\.\d+)?$/;
/** Comma-separated combinations of Pauli matrices. */
const PAULIS = /^ *[XYZ]+ *(, *[XYZ]+ *)*$/;

const REGULARIZATION: PluginSetting = {
  key: "regularizationC",
  label: "Regularization C:",
  default: 1,
  pattern: POSITIVE,
};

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
    REGULARIZATION,
    {
      key: "degree",
      label: "Degree:",
      default: 3,
      pattern: COUNT,
      kernels: ["poly"],
    },
  ],
  "Quantum Support Vector Machine": [
    {
      key: "kernelEnum",
      label: "Quantum Kernel:",
      default: "zz_kernel",
      options: [
        { value: "z_kernel", label: "Z Kernel" },
        { value: "zz_kernel", label: "ZZ Kernel" },
        { value: "pauli_kernel", label: "Pauli Kernel" },
      ],
      alwaysSent: true,
    },
    REGULARIZATION,
    {
      key: "dataMapsEnum",
      label: "Data Map:",
      default: "havlicek_kernel",
      options: [
        { value: "havlicek_kernel", label: "Havlíček" },
        { value: "suzuki_kernel8", label: "Suzuki 8" },
        { value: "suzuki_kernel9", label: "Suzuki 9" },
        { value: "suzuki_kernel10", label: "Suzuki 10" },
        { value: "suzuki_kernel11", label: "Suzuki 11" },
        { value: "suzuki_kernel12", label: "Suzuki 12" },
      ],
      advanced: true,
    },
    {
      key: "entanglementPattern",
      label: "Entanglement:",
      default: "full",
      options: [
        { value: "full", label: "Full" },
        { value: "linear", label: "Linear" },
        { value: "circular", label: "Circular" },
      ],
      advanced: true,
      kernels: ["zz_kernel", "pauli_kernel"],
    },
    {
      key: "paulis",
      label: "Pauli Matrices:",
      default: "Z,ZZ",
      pattern: PAULIS,
      advanced: true,
      kernels: ["pauli_kernel"],
    },
    {
      key: "backend",
      label: "Simulator:",
      default: "aer_statevector_simulator",
      options: [
        { value: "aer_statevector_simulator", label: "Statevector" },
        { value: "aer_qasm_simulator", label: "QASM" },
      ],
      advanced: true,
    },
    {
      key: "reps",
      label: "Repetitions:",
      default: 2,
      pattern: COUNT,
      advanced: true,
    },
    {
      key: "shots",
      label: "Shots:",
      default: 1000,
      pattern: COUNT,
      advanced: true,
    },
  ],
};

/** Blocks that use the plugin of another block, as block -> name in the request. */
const SHARED_PLUGINS: Record<string, string> = {
  "Quantum Support Vector Machine": "Support Vector Machine",
};

/** The plugin and its settings as the backend expects them. */
export function pluginRequest(
  pluginName: string,
  stored?: Record<string, string | number | boolean>,
) {
  const parameters = { ...stored };
  for (const setting of PLUGIN_SETTINGS[pluginName] ?? []) {
    if (setting.alwaysSent) parameters[setting.key] ??= setting.default;
  }
  return {
    pluginName: SHARED_PLUGINS[pluginName] ?? pluginName,
    ...(Object.keys(parameters).length > 0 && { parameters }),
  };
}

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
