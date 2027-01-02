import { useStore } from "@/config/store";
import {
  parseSetting,
  visibleSettings,
  type PluginSetting,
} from "@/lib/pluginSettings";
import { SelectField, TextField } from "./blockFields";

const CLASSICAL_FIELD_CLASS = "border-orange-300 focus:border-orange-400";

/** The settings of a machine learning block, text fields next to each other share a row. */
export const PluginSettings = ({
  nodeId,
  pluginName,
  parameters,
  isQuantum,
}: {
  nodeId: string;
  pluginName: string;
  parameters?: Record<string, string | number | boolean>;
  isQuantum: boolean;
}) => {
  const updateNodeValue = useStore((state: any) => state.updateNodeValue);
  const settings = visibleSettings(pluginName, parameters);
  if (settings.length === 0) return null;

  const field = (setting: PluginSetting) => {
    const props = {
      label: setting.label,
      value: String(parameters?.[setting.key] ?? setting.default),
      onChange: (text: string) =>
        updateNodeValue(nodeId, "parameters", {
          ...parameters,
          [setting.key]: parseSetting(setting, text),
        }),
      className: isQuantum ? undefined : CLASSICAL_FIELD_CLASS,
    };
    return (
      <div
        key={setting.key}
        className={setting.options ? "basis-full" : "flex-1 min-w-0"}
      >
        {setting.options ? (
          <SelectField options={setting.options} {...props} />
        ) : (
          <TextField
            isValid={(text) => parseSetting(setting, text) !== undefined}
            {...props}
          />
        )}
      </div>
    );
  };

  const advanced = settings.filter((setting) => setting.advanced);

  return (
    <div className="px-4 py-2 flex flex-wrap gap-2">
      {settings.filter((setting) => !setting.advanced).map(field)}
      {advanced.length > 0 && (
        <details className="basis-full">
          <summary className="nodrag cursor-pointer text-xs font-semibold text-gray-700">
            Advanced
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">{advanced.map(field)}</div>
        </details>
      )}
    </div>
  );
};
