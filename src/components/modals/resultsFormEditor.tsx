import { useState } from "react";
import { createPortal } from "react-dom";
import { Pencil, Trash2, X } from "lucide-react";
import { RESULTS_FORM_EXAMPLE, resultsFormProblem } from "@/lib/resultsForm";
import { UploadButton } from "./blockImplementationEditor";

function ResultsFormDialog({
  value,
  onSave,
  onClose,
}: {
  value: string | undefined;
  onSave: (html: string) => void;
  onClose: () => void;
}) {
  const [html, setHtml] = useState(value ?? RESULTS_FORM_EXAMPLE);
  const problem = resultsFormProblem(html);

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40">
      <div className="flex max-h-[90vh] w-[min(1000px,95vw)] flex-col rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="font-semibold">Results form</div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-3 overflow-auto p-4 text-sm">
          <p className="text-xs text-gray-600">
            HTML of an embedded Camunda 7 form, shown in the Tasklist for the
            task <i>Analyze Results</i>. Code in{" "}
            <code>{'<script cam-script type="text/form-script">'}</code> can
            load the results: <code>camForm.taskId</code> is the ID of the task,
            whose variables the Camunda REST API returns. The code runs with the
            rights of the user logged in to Camunda, so only use forms you
            trust.
          </p>
          <div className="flex items-center justify-between">
            <span className="font-medium">HTML</span>
            <UploadButton
              label="Upload .html"
              accept=".html,.htm,text/html"
              onText={setHtml}
            />
          </div>
          <textarea
            className="h-[55vh] w-full rounded border p-2 font-mono text-xs"
            spellCheck={false}
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            aria-label="HTML of the results form"
          />
          {problem && <span className="text-xs text-red-600">{problem}</span>}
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
            disabled={!!problem}
            onClick={() => {
              onSave(html);
              onClose();
            }}
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Apply
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** "Results Form" section of the domain profile editor, see lib/resultsForm.ts. */
export function ResultsFormEditor({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (html: string | undefined) => void;
}) {
  const [editing, setEditing] = useState(false);
  const problem = value ? resultsFormProblem(value) : null;

  return (
    <section className="rounded-lg border border-gray-200 bg-white">
      <div className="border-b bg-gray-50 px-4 py-3">
        <div className="text-sm font-semibold text-gray-800">Results Form</div>
        <div className="text-xs text-gray-500 mt-0.5">
          Your own UI for the results of a workflow, shown in Camunda for the
          task Analyze Results
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 p-4 text-sm">
        <span className={value ? "" : "italic text-gray-400"}>
          {value
            ? `HTML form, ${value.trimEnd().split("\n").length} lines`
            : "No form, Camunda shows its generated form"}
        </span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-2 py-1 text-xs hover:bg-gray-100"
        >
          <Pencil size={12} />
          {value ? "Edit" : "Add"}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-1 text-xs text-red-600 hover:bg-red-200"
            title="Remove the results form"
            aria-label="Remove the results form"
          >
            <Trash2 size={12} />
          </button>
        )}
        {problem && <span className="text-xs text-red-600">{problem}</span>}
      </div>
      {editing && (
        <ResultsFormDialog
          value={value}
          onSave={onChange}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}
