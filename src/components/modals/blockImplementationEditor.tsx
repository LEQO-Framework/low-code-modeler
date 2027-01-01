import { useState } from "react";
import { createPortal } from "react-dom";
import { Calculator, Code, FileUp, Pencil, Trash2, X } from "lucide-react";
import type { EditableNodeProfile } from "@/lib/domainProfileValidation";
import {
  ComputedValuesDefinition,
  validateComputedValues,
} from "@/lib/computedValues";

/** Value a data type block is compiled to when the model becomes a workflow. */
export const LITERAL_TYPES = [
  { value: "", label: "None" },
  { value: "int", label: "Integer (first property)" },
  { value: "float", label: "Float (first property)" },
  { value: "json", label: "JSON (all properties)" },
];

type ImplementationFields = Pick<
  EditableNodeProfile,
  | "implementation"
  | "implementationLanguage"
  | "requirements"
  | "literalType"
  | "files"
  | "computedValues"
>;

/** Names after the "# @input" and "# @output" annotations of the code. */
export function annotatedNames(code: string, kind: "input" | "output") {
  const names: string[] = [];
  for (const match of code.matchAll(
    new RegExp(`^\\s*#\\s*@${kind}\\b(.*)$`, "gm"),
  )) {
    names.push(
      ...match[1]
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean),
    );
  }
  return names;
}

function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

/** File content as base64 (the format of the files of a block). */
function readBase64File(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",", 2)[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Size of base64 content in bytes. */
const decodedSize = (base64: string) =>
  Math.floor((base64.length * 3) / 4) - (base64.match(/=*$/)?.[0].length ?? 0);

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const RESERVED_FILE_NAMES = ["service.py", "requirements.txt"];

/**
 * Files of the implementation, e.g. the data it reads. They are packaged next to the
 * code of the generated service, so the code opens them by name.
 */
function FilesEditor({
  files,
  onChange,
}: {
  files: Record<string, string>;
  onChange: (files: Record<string, string>) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const entries = Object.entries(files);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="font-medium">
          Files{" "}
          <span className="font-normal text-gray-500">
            (e.g. data; the code opens them by name, e.g.{" "}
            <code>open(&quot;data.npz&quot;, &quot;rb&quot;)</code>)
          </span>
        </span>
        <label className="inline-flex items-center gap-1 cursor-pointer rounded border border-gray-300 bg-white px-2 py-1 text-xs hover:bg-gray-100">
          <FileUp size={12} />
          Add files
          <input
            type="file"
            multiple
            className="hidden"
            onChange={async (e) => {
              const chosen = Array.from(e.target.files ?? []);
              e.target.value = "";
              const reserved = chosen.find((file) =>
                RESERVED_FILE_NAMES.includes(file.name),
              );
              if (reserved) {
                setError(`"${reserved.name}" is used by the generated service.`);
                return;
              }
              setError(null);
              const added = await Promise.all(
                chosen.map(
                  async (file) => [file.name, await readBase64File(file)] as const,
                ),
              );
              onChange({ ...files, ...Object.fromEntries(added) });
            }}
          />
        </label>
      </div>
      {error && <span className="text-xs text-red-600">{error}</span>}
      {entries.length === 0 ? (
        <span className="text-xs italic text-gray-400">No files</span>
      ) : (
        <ul className="divide-y rounded border text-xs">
          {entries.map(([name, content]) => (
            <li key={name} className="flex items-center justify-between px-2 py-1">
              <span className="font-mono">{name}</span>
              <span className="flex items-center gap-2 text-gray-500">
                {formatBytes(decodedSize(content))}
                <button
                  type="button"
                  className="rounded bg-red-100 p-1 text-red-600 hover:bg-red-200"
                  title={`Remove ${name}`}
                  onClick={() =>
                    onChange(
                      Object.fromEntries(entries.filter(([n]) => n !== name)),
                    )
                  }
                >
                  <Trash2 size={10} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function UploadButton({
  label,
  accept,
  onText,
}: {
  label: string;
  accept: string;
  onText: (text: string) => void;
}) {
  return (
    <label className="inline-flex items-center gap-1 cursor-pointer rounded border border-gray-300 bg-white px-2 py-1 text-xs hover:bg-gray-100">
      <FileUp size={12} />
      {label}
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          // the same file can be chosen again
          e.target.value = "";
          if (file) onText(await readTextFile(file));
        }}
      />
    </label>
  );
}

/**
 * Code dialog of a block: the python implementation, run as a service task when the
 * model is transformed into a workflow, and its pip requirements.
 */
function ImplementationDialog({
  node,
  onSave,
  onClose,
}: {
  node: EditableNodeProfile;
  onSave: (fields: ImplementationFields) => void;
  onClose: () => void;
}) {
  const [code, setCode] = useState(node.implementation ?? "");
  const [requirements, setRequirements] = useState(node.requirements ?? "");
  const [files, setFiles] = useState<Record<string, string>>(node.files ?? {});

  const inputs = annotatedNames(code, "input");
  const outputs = annotatedNames(code, "output");
  const portNames = (ports: { name: string }[]) =>
    ports.map((p) => p.name.trim()).filter(Boolean);
  const missingInputs = portNames(node.inputs).filter(
    (name) => !inputs.includes(name),
  );
  const missingOutputs = portNames(node.outputs).filter(
    (name) => !outputs.includes(name),
  );

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40">
      <div className="flex max-h-[90vh] w-[min(1000px,95vw)] flex-col rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="font-semibold">
            Implementation of {node.label || "the block"}
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-3 overflow-auto p-4 text-sm">
          <p className="text-xs text-gray-600">
            Python code that is executed as a service task of the workflow.
            Annotate the variables it reads with{" "}
            <code># @input name, …</code> and the variables it sets with{" "}
            <code># @output name, …</code>; they are named like the ports of
            the block. An assignment after a bare <code># @input</code> line
            is an optional input with a default value.
          </p>

          <div className="flex items-center justify-between">
            <span className="font-medium">Python code</span>
            <UploadButton
              label="Upload .py"
              accept=".py,text/x-python,text/plain"
              onText={setCode}
            />
          </div>
          <textarea
            className="h-[45vh] w-full rounded border p-2 font-mono text-xs"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={"# @input x\n# @output y\ny = x * 2"}
          />
          {code.trim() && (missingInputs.length > 0 || missingOutputs.length > 0) && (
            <div className="rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-800">
              {missingInputs.length > 0 && (
                <div>
                  Inputs without <code>@input</code>:{" "}
                  {missingInputs.join(", ")}
                </div>
              )}
              {missingOutputs.length > 0 && (
                <div>
                  Outputs without <code>@output</code>:{" "}
                  {missingOutputs.join(", ")}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="font-medium">
              Requirements{" "}
              <span className="font-normal text-gray-500">
                (requirements.txt, in addition to the imported packages)
              </span>
            </span>
            <UploadButton
              label="Upload requirements.txt"
              accept=".txt,text/plain"
              onText={setRequirements}
            />
          </div>
          <textarea
            className="h-24 w-full rounded border p-2 font-mono text-xs"
            spellCheck={false}
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder="numpy==2.1.3"
          />

          <FilesEditor files={files} onChange={setFiles} />
        </div>

        <div className="flex justify-end gap-2 border-t px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-gray-100 px-4 py-2 text-sm hover:bg-gray-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                implementation: code.trim() ? code : undefined,
                implementationLanguage: code.trim() ? "python" : undefined,
                requirements: requirements.trim() ? requirements : undefined,
                files: Object.keys(files).length > 0 ? files : undefined,
              });
              onClose();
            }}
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
          >
            Apply
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * "Implementation" cell of a block in the domain profile editor. Operators get python
 * code (uploaded or written here); data types choose the value they pass on in a
 * workflow.
 */
function ImplementationCell({
  node,
  isOperator,
  isDataType,
  onChange,
}: {
  node: EditableNodeProfile;
  isOperator: boolean;
  isDataType: boolean;
  onChange: (fields: ImplementationFields) => void;
}) {
  const [editing, setEditing] = useState(false);

  if (isDataType) {
    return (
      <label className="flex flex-col gap-1 text-left text-xs">
        <span className="text-gray-600">Value in a workflow</span>
        <select
          className="rounded border bg-white px-2 py-1"
          value={node.literalType ?? ""}
          onChange={(e) =>
            onChange({ literalType: e.target.value || undefined })
          }
          title="The value a block of this type passes to the next blocks when the model is transformed into a workflow"
        >
          {LITERAL_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (!isOperator) {
    return (
      <span className="text-xs italic text-gray-400">Choose a category</span>
    );
  }

  const code = node.implementation ?? "";
  const lines = code ? code.split("\n").length : 0;
  const inputs = annotatedNames(code, "input");
  const outputs = annotatedNames(code, "output");

  return (
    <div className="flex flex-col items-start gap-1 text-left text-xs">
      {code ? (
        <>
          <span className="inline-flex items-center gap-1 font-medium text-gray-800">
            <Code size={12} /> Python, {lines} lines
          </span>
          <span className="text-gray-500">
            {inputs.join(", ") || "–"} → {outputs.join(", ") || "–"}
          </span>
          {node.files && Object.keys(node.files).length > 0 && (
            <span className="text-gray-500">
              + files: {Object.keys(node.files).join(", ")} (
              {formatBytes(
                Object.values(node.files).reduce(
                  (sum, content) => sum + decodedSize(content),
                  0,
                ),
              )}
              )
            </span>
          )}
          {node.requirements?.trim() && (
            <span className="text-gray-500">
              + {node.requirements.trim().split("\n").length} requirement lines
            </span>
          )}
        </>
      ) : (
        <span className="italic text-gray-400">No implementation</span>
      )}

      <div className="mt-1 flex flex-wrap gap-1">
        <UploadButton
          label={code ? "Replace" : "Upload .py"}
          accept=".py,text/x-python,text/plain"
          onText={(text) =>
            onChange({ implementation: text, implementationLanguage: "python" })
          }
        />
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-2 py-1 hover:bg-gray-100"
        >
          <Pencil size={12} />
          {code ? "Edit" : "Write"}
        </button>
        {code && (
          <button
            type="button"
            onClick={() =>
              onChange({
                implementation: undefined,
                implementationLanguage: undefined,
                requirements: undefined,
                files: undefined,
              })
            }
            className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-1 text-red-600 hover:bg-red-200"
            title="Remove the implementation"
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>

      {editing && (
        <ImplementationDialog
          node={node}
          onSave={onChange}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}

const COMPUTED_VALUES_EXAMPLE: ComputedValuesDefinition = {
  title: "Resources",
  inputs: { n: { block: "Name of an upstream block", property: "Value" } },
  values: [{ name: "qubits", expression: "2 * ceil(log2(n))" }],
  display: ["Qubits: **{qubits}**"],
  warnings: [{ when: "qubits > 54", message: "Needs {qubits} qubits." }],
};

/**
 * Editor of the computed values of a block (JSON, see lib/computedValues.ts): formulas
 * over properties of upstream blocks, shown on the block, with warnings.
 */
function ComputedValuesDialog({
  node,
  onSave,
  onClose,
}: {
  node: EditableNodeProfile;
  onSave: (definition: ComputedValuesDefinition | undefined) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(
    JSON.stringify(node.computedValues ?? COMPUTED_VALUES_EXAMPLE, null, 2),
  );
  let parsed: unknown;
  let problems: string[];
  try {
    parsed = JSON.parse(text);
    problems = validateComputedValues(parsed);
  } catch (error) {
    problems = [`Invalid JSON: ${(error as Error).message}`];
  }

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40">
      <div className="flex max-h-[90vh] w-[min(900px,95vw)] flex-col rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="font-semibold">
            Computed values of {node.label || "the block"}
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-col gap-2 overflow-auto p-4 text-sm">
          <p className="text-xs text-gray-600">
            Values the block computes from the model and shows, e.g. the
            resources a configuration needs. <code>inputs</code> read a property
            of a block upstream (by block name, or <code>&quot;self&quot;</code>
            ; <code>aggregate</code>: first, min, max or sum).{" "}
            <code>values</code> are formulas over the inputs and the values
            before them: <code>+ - * / % ^</code>, comparisons,{" "}
            <code>and or not</code>, <code>c ? a : b</code>, min, max, abs,
            ceil, floor, round, sqrt, log, log2, log10, exp and{" "}
            <code>sum(k, from, to, formula)</code>. <code>display</code> lines
            insert values with <code>{"{name}"}</code> or{" "}
            <code>{"{name:1}"}</code> (decimals), <code>**bold**</code>.{" "}
            <code>warnings</code> are shown and reported by the validation when
            their condition holds.
          </p>
          <textarea
            className="h-[50vh] w-full rounded border p-2 font-mono text-xs"
            spellCheck={false}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {problems.length > 0 && (
            <ul className="rounded border border-red-300 bg-red-50 px-2 py-1 text-xs text-red-700">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex justify-between gap-2 border-t px-4 py-3">
          <button
            type="button"
            onClick={() => {
              onSave(undefined);
              onClose();
            }}
            className="rounded bg-red-100 px-4 py-2 text-sm text-red-600 hover:bg-red-200"
          >
            Remove
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded bg-gray-100 px-4 py-2 text-sm hover:bg-gray-200"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={problems.length > 0}
              onClick={() => {
                onSave(parsed as ComputedValuesDefinition);
                onClose();
              }}
              className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * "Implementation" cell of a block in the domain profile editor: the implementation
 * (operators) or workflow value (data types), and the computed values of the block.
 */
export function BlockImplementationEditor(props: {
  node: EditableNodeProfile;
  isOperator: boolean;
  isDataType: boolean;
  onChange: (fields: ImplementationFields) => void;
}) {
  const [editingValues, setEditingValues] = useState(false);
  const definition = props.node.computedValues;
  return (
    <div className="flex flex-col gap-2">
      <ImplementationCell {...props} />
      <div className="flex flex-col items-start gap-1 border-t pt-2 text-left text-xs">
        {definition && (
          <span className="text-gray-600">
            {definition.title ?? "Computed values"}:{" "}
            {(definition.values ?? []).length} formulas
            {(definition.warnings ?? []).length > 0 &&
              `, ${(definition.warnings ?? []).length} warnings`}
          </span>
        )}
        <button
          type="button"
          onClick={() => setEditingValues(true)}
          className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-2 py-1 hover:bg-gray-100"
          title="Values the block computes from the model by formulas, e.g. required resources"
        >
          <Calculator size={12} />
          {definition ? "Edit computed values" : "Add computed values"}
        </button>
      </div>
      {editingValues && (
        <ComputedValuesDialog
          node={props.node}
          onSave={(computedValues) => props.onChange({ computedValues })}
          onClose={() => setEditingValues(false)}
        />
      )}
    </div>
  );
}
