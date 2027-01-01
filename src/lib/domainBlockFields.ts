import { templates } from "@/constants";

/**
 * Fields of a domain block that are not shown on the block but used when the model
 * is transformed: the python implementation of an operator (and its requirements),
 * the value a data type passes on in a workflow and the values the block computes
 * from the model (see computedValues.ts).
 */
export const DOMAIN_BLOCK_FIELDS = [
  "computedValues",
  "literalType",
  "implementation",
  "implementationLanguage",
  "requirements",
] as const;

/**
 * Files of an operator's implementation (e.g. the data it reads), as file name ->
 * base64 content. They stay in the domain profile (not copied into the blocks of a
 * model, which would make every saved model large) and are added to the request when
 * the model is transformed, see {@link withProfileBlockFiles}.
 */
export type BlockFiles = Record<string, string>;

type ProfileLike = { domainBlocks?: Record<string, { content?: any }> };

function profileBlocks(profile: ProfileLike | undefined) {
  const blocks = new Map<string, any>();
  for (const [category, entry] of Object.entries(profile?.domainBlocks ?? {})) {
    if (category === templates || !Array.isArray(entry?.content)) continue;
    for (const block of entry.content) {
      if (block?.label) blocks.set(block.label, block);
    }
  }
  return blocks;
}

/** Nodes with an implementation get the files of their block in the domain profile. */
export function withProfileBlockFiles<T extends { data?: any }>(
  nodes: T[],
  profile: ProfileLike | undefined,
): T[] {
  const blocks = profileBlocks(profile);
  return nodes.map((node) => {
    const files: BlockFiles | undefined = blocks.get(node.data?.label)?.files;
    if (!node.data?.implementation || !files || Object.keys(files).length === 0) {
      return node;
    }
    return { ...node, data: { ...node.data, files } };
  });
}

/**
 * Blocks of a template take these fields from the block of the same name in the
 * domain profile, so a template does not carry copies of the code and always uses the
 * implementation as edited in the domain profile editor.
 */
export function withProfileBlockFields<
  T extends { nodes?: any[] } | null | undefined,
>(flow: T, profile: ProfileLike | undefined): T {
  if (!flow?.nodes || !profile?.domainBlocks) return flow;
  const blocks = profileBlocks(profile);
  return {
    ...flow,
    nodes: flow.nodes.map((node) => {
      const block = blocks.get(node?.data?.label);
      if (!block) return node;
      const fields = Object.fromEntries(
        DOMAIN_BLOCK_FIELDS.filter((key) => block[key]).map((key) => [
          key,
          block[key],
        ]),
      );
      return { ...node, data: { ...node.data, ...fields } };
    }),
  };
}
