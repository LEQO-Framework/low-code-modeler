/**
 * Turns the error responses of the low-code backend into items for the validation dialog.
 */
import type { ModelValidationItem } from "./modelValidation";

interface RequestError {
  type: string;
  loc: (string | number)[];
  msg: string;
  input?: unknown;
}

interface LocatedError {
  node: any;
  field: string;
  message: string;
  value: string;
}

const GENERAL_ERROR = { nodeId: null, nodeType: "flow" };

/** An array can have an error for each of its values, so only the first ones are listed. */
const MAX_FIELDS_PER_BLOCK = 5;

/**
 * For a block inside a container, the backend reports the errors of every block type it tried.
 * This keeps only the errors of the type the block actually has.
 */
function withoutOtherBlockTypes(errors: RequestError[]): RequestError[] {
  const otherTypes = errors
    .filter((e) => e.type === "literal_error" && e.loc.at(-1) === "type")
    .map((e) => e.loc.slice(0, -1));
  const remaining = errors.filter(
    (e) =>
      !otherTypes.some((prefix) =>
        prefix.every((part, i) => part === e.loc[i]),
      ),
  );
  return remaining.length > 0 ? remaining : errors;
}

/** Follows the path of the error through the request to find the block and its field. */
function locateError(error: RequestError, request: unknown): LocatedError {
  let current: any = request;
  let node: any = null;
  let field: (string | number)[] = [];

  const path = error.loc.slice(1); // without the leading "body"
  for (let i = 0; i < path.length; i++) {
    const part = path[i];
    if (typeof part === "string" && (current ?? null) === null) continue;
    if (typeof part === "string" && typeof current !== "object") continue;

    current = current?.[part];
    field.push(part);
    if (path[i - 1] === "nodes" && typeof part === "number") {
      node = current;
      field = [];
      i++; // skip the block type that follows the index
    }
  }

  const hasValue =
    error.input !== undefined &&
    (error.input === null || typeof error.input !== "object");
  return {
    node: node?.id ? node : null,
    field: field.join("."),
    message: error.msg.replace(/^Value error, /, ""),
    value: hasValue ? ` (got ${JSON.stringify(error.input)})` : "",
  };
}

/** One line per field with an error. */
function describeFields(errors: LocatedError[]): string {
  const byField = Map.groupBy(errors, (e) => e.field);
  const lines = [...byField].map(([field, [first, ...others]]) => {
    const message = others.length > 0 ? "Invalid value" : first.message;
    return `${field ? `${field}: ` : ""}${message}${first.value}`;
  });
  const hidden = lines.length - MAX_FIELDS_PER_BLOCK;
  return hidden > 0
    ? [...lines.slice(0, MAX_FIELDS_PER_BLOCK), `… and ${hidden} more`].join(
        "\n",
      )
    : lines.join("\n");
}

/**
 * Errors of a request that the backend rejected right away.
 *
 * @param body The response body, parsed if it is JSON
 * @param request The request that was sent, used to find the affected blocks
 */
export function rejectedRequestIssues(
  status: number,
  body: any,
  request: unknown,
): ModelValidationItem[] {
  if (Array.isArray(body?.detail)) {
    const errors = withoutOtherBlockTypes(body.detail).map((e) =>
      locateError(e, request),
    );
    return [...Map.groupBy(errors, (e) => e.node)].map(
      ([node, nodeErrors]) => ({
        ...(node ? { nodeId: node.id, nodeType: node.type } : GENERAL_ERROR),
        description: describeFields(nodeErrors),
      }),
    );
  }
  const reason = typeof body?.detail === "string" ? `: ${body.detail}` : ".";
  return [
    {
      ...GENERAL_ERROR,
      description: `The backend rejected the model (HTTP ${status})${reason}`,
    },
  ];
}

/** Removes the general "Enrichment failed" line if the actual reasons are listed below it. */
function withoutEnrichmentHeader(text: string): string {
  const [first, ...reasons] = text.split("\n");
  return first === "Enrichment failed" && reasons.length > 0
    ? reasons.map((line) => line.replace(/^│ /, "")).join("\n")
    : text;
}

/** Error of a job that failed, from the problem details (RFC 7807) in its result. */
export function failedJobIssues(problem: any): ModelValidationItem[] {
  const text =
    typeof problem === "string" ? problem : problem?.detail || problem?.title;
  const description = String(text ?? "")
    .split("Traceback (most recent call last):")[0]
    .trim();
  return [
    {
      ...(problem?.node?.id
        ? { nodeId: problem.node.id, nodeType: problem.node.type }
        : GENERAL_ERROR),
      description:
        withoutEnrichmentHeader(description) ||
        "The backend reported that the job failed.",
    },
  ];
}
