import { DOMAIN_BLOCK_FIELDS } from "./domainBlockFields";

/** A model of a domain profile, offered in the "Templates" category of the palette. */
export type ProfileTemplate = {
  label: string;
  description: string;
  flowData: any;
};

/** `name`, with a number added if it is taken (upper and lower case are the same). */
export function uniqueTemplateName(name: string, taken: string[]): string {
  const used = new Set(taken.map((t) => t.trim().toLowerCase()));
  const base = name.trim() || "Template";
  let candidate = base;
  for (let i = 2; used.has(candidate.toLowerCase()); i++) {
    candidate = `${base} ${i}`;
  }
  return candidate;
}

/**
 * Template from a model: the one on the canvas, a saved model file or an exported user
 * template. Code that the blocks have in the domain profile is left out, it is added
 * again when the template is inserted (see withProfileBlockFields). Throws if the
 * model cannot be used.
 */
export function createProfileTemplate(
  model: any,
  blocks: { label: string }[],
  takenNames: string[],
): ProfileTemplate {
  const flow = model?.flowData ?? model;
  if (!Array.isArray(flow?.nodes) || !Array.isArray(flow?.edges)) {
    throw new Error("This is not a model, it has no nodes and edges.");
  }
  if (flow.nodes.length === 0) throw new Error("The model is empty.");

  const metadata = Array.isArray(flow.metadata)
    ? flow.metadata[0]
    : flow.metadata;
  const blockOf = new Map<string, any>(blocks.map((b) => [b.label, b]));
  const nodes = flow.nodes.map((node: any) => {
    const block = blockOf.get(node?.data?.label);
    const data = { ...node.data };
    for (const field of DOMAIN_BLOCK_FIELDS) {
      if (block?.[field]) delete data[field];
    }
    return { ...node, selected: false, data };
  });

  return {
    label: uniqueTemplateName(model.name || metadata?.name || "", takenNames),
    description: model.description || metadata?.description || "",
    // a copy, later changes of the model do not change the template
    flowData: JSON.parse(
      JSON.stringify({ nodes, edges: flow.edges, metadata }),
    ),
  };
}
