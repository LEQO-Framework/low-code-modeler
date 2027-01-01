import {
  GateNode,
  PluginNode,
  parameterized_one_qubit,
  parameterized_two_qubit,
} from "@/constants";

/** Data of a new block on the canvas, from its entry in the palette. */
export function createNodeData(
  def: any,
  pluginData: any,
  angleUnit: string,
): Record<string, any> {
  return {
    label: def.label,

    inputs: [],
    outputs: [],

    children: [],

    implementation: "",
    implementationType: "",
    uncomputeImplementationType: "",
    uncomputeImplementation: "",

    completionGuaranteed: def?.completionGuaranteed ?? false,

    compactOptions: def?.compactOptions ?? [],

    ...(def.type === GateNode &&
      [...parameterized_one_qubit, ...parameterized_two_qubit].includes(
        def.data?.label ?? def.label,
      ) && { parameterType: angleUnit }),

    // e.g. the label and control value of a controlled-0 gate
    ...(def.type === GateNode && def.data),

    ...(def.type === PluginNode && {
      pluginName: pluginData?.name,
      dataInputs: pluginData?.mockDataInputs ?? [],
      dataOutputs: pluginData?.mockDataOutputs ?? [],
    }),

    ...(def?.properties && { properties: def.properties }),
    ...(def?.constraints && { constraints: def.constraints }),
    ...(def?.mapping && { mapping: def.mapping }),
    ...(def?.description && { description: def.description }),
    ...(def?.outputType && { outputType: def.outputType }),
    ...(def?.icon && { icon: def.icon }),
    ...(def?.isDataType && { isDataType: def.isDataType }),
    ...(def?.inputPorts && { inputPorts: def.inputPorts }),
    ...(def?.outputPorts && { outputPorts: def.outputPorts }),
    ...(def?.enumValues && { enumValues: def.enumValues }),
    ...(def?.operatorKind && { operatorKind: def.operatorKind }),

    // values computed by formulas of the domain profile (lib/computedValues.ts)
    ...(def?.computedValues && { computedValues: def.computedValues }),
    // domain profile blocks: the literal a data type compiles to, or the code of an
    // operator that runs as a service of the workflow
    ...(def?.literalType && { literalType: def.literalType }),
    ...(def?.implementation && {
      implementation: def.implementation,
      implementationLanguage: def.implementationLanguage ?? "python",
    }),
    ...(def?.requirements && { requirements: def.requirements }),
  };
}
