import { useState } from "react";
import { Plus, X } from "lucide-react";
import {
  ProfileTemplate,
  createProfileTemplate,
  uniqueTemplateName,
} from "@/lib/profileTemplates";
import { flowSchematic } from "@/lib/templatePreview";
import { UploadButton } from "./blockImplementationEditor";

/** "Templates" section of the domain profile editor: models offered in the palette. */
export function ProfileTemplatesEditor({
  value,
  blocks,
  getCurrentModel,
  onChange,
}: {
  value: ProfileTemplate[];
  /** Blocks of the profile, templates use their implementations. */
  blocks: { label: string }[];
  /** The model on the canvas. */
  getCurrentModel: () => any;
  onChange: (templates: ProfileTemplate[]) => void;
}) {
  const [error, setError] = useState<string | null>(null);

  const add = (readModel: () => any) => {
    try {
      const names = value.map((t) => t.label);
      onChange([...value, createProfileTemplate(readModel(), blocks, names)]);
      setError(null);
    } catch (err) {
      setError(
        err instanceof SyntaxError
          ? "The file is not valid JSON."
          : (err as Error).message,
      );
    }
  };

  const update = (index: number, fields: Partial<ProfileTemplate>) =>
    onChange(value.map((t, i) => (i === index ? { ...t, ...fields } : t)));

  return (
    <section className="rounded-lg border border-gray-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-gray-50 px-4 py-3">
        <div>
          <div className="text-sm font-semibold text-gray-800">Templates</div>
          <div className="text-xs text-gray-500 mt-0.5">
            Models offered in the palette; their blocks use the implementations
            above
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => add(getCurrentModel)}
            className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-2 py-1 text-xs hover:bg-gray-100"
            title="Add the model on the canvas as a template"
          >
            <Plus size={12} />
            Add current model
          </button>
          <UploadButton
            label="Add model file"
            accept=".json,application/json"
            onText={(text) => add(() => JSON.parse(text))}
          />
        </div>
      </div>
      {error && <div className="px-4 pt-3 text-xs text-red-600">{error}</div>}
      {value.length === 0 ? (
        <div className="p-4 text-sm italic text-gray-400">No templates</div>
      ) : (
        <ul className="flex flex-wrap gap-3 p-4">
          {value.map((template, index) => (
            <li
              key={template.label}
              className="flex w-72 flex-col gap-2 rounded border p-2 text-sm"
            >
              <div className="flex items-center gap-2">
                <input
                  className="min-w-0 flex-1 rounded border px-2 py-1"
                  defaultValue={template.label}
                  aria-label="Name of the template"
                  onBlur={(e) => {
                    // names are unique and not empty
                    const name = e.target.value.trim()
                      ? uniqueTemplateName(
                          e.target.value,
                          value
                            .filter((_, i) => i !== index)
                            .map((t) => t.label),
                        )
                      : template.label;
                    e.target.value = name;
                    if (name !== template.label) update(index, { label: name });
                  }}
                />
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                  className="bg-red-100 text-red-600 rounded-full p-1 hover:bg-red-200"
                  title={`Remove the template ${template.label}`}
                  aria-label={`Remove the template ${template.label}`}
                >
                  <X size={12} />
                </button>
              </div>
              <img
                src={flowSchematic(template.flowData)}
                alt=""
                className="h-24 w-full object-contain"
              />
              <textarea
                className="h-14 rounded border px-2 py-1 text-xs"
                value={template.description}
                placeholder="Description"
                aria-label={`Description of the template ${template.label}`}
                onChange={(e) => update(index, { description: e.target.value })}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
