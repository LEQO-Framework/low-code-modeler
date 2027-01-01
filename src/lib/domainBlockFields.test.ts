import { expect, it } from "vitest";
import { withProfileBlockFields, withProfileBlockFiles } from "./domainBlockFields";

const files = { "d1.npz": "AAAA" };
const profile = {
  domainBlocks: {
    "Classical Operators": {
      content: [
        { label: "Optimizer", implementation: "y = 1", files },
        { label: "No files", implementation: "y = 2", files: {} },
      ],
    },
    // templates are models, not blocks
    Templates: { content: [{ label: "Pipeline", files }] },
  },
};
const node = (label: string, implementation = "code") => ({
  data: { label, implementation },
});

it("adds the files of the profile to blocks with an implementation", () => {
  const nodes = [
    node("Optimizer"),
    node("Optimizer", ""),
    node("No files"),
    node("Pipeline"),
    node("Unknown"),
  ];
  const result = withProfileBlockFiles(nodes, profile);
  expect(result[0].data).toEqual({ ...nodes[0].data, files });
  expect(result.slice(1)).toEqual(nodes.slice(1));
});

it("changes nothing without a profile", () => {
  const nodes = [node("Optimizer")];
  expect(withProfileBlockFiles(nodes, undefined)).toEqual(nodes);
  expect(withProfileBlockFields({ nodes }, undefined)).toEqual({ nodes });
  expect(withProfileBlockFields(null, profile)).toBeNull();
});

it("updates only blocks of the profile in a template", () => {
  const nodes = [node("Optimizer", "old"), node("Unknown", "own")];
  const flow = withProfileBlockFields({ nodes }, profile);
  expect(flow.nodes.map((n) => n.data.implementation)).toEqual(["y = 1", "own"]);
});
