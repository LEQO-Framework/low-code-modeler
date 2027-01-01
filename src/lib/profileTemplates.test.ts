import { describe, expect, it } from "vitest";
import { withProfileBlockFields } from "./domainBlockFields";
import { createProfileTemplate, uniqueTemplateName } from "./profileTemplates";

const block = { label: "Optimizer", implementation: "y = 1" };
const model = () => ({
  nodes: [
    { id: "a", selected: true, data: { label: "Optimizer", implementation: "y = 1" } },
    { id: "b", data: { label: "Other", implementation: "own code" } },
  ],
  edges: [{ id: "e", source: "a", target: "b" }],
  metadata: { name: "Pipeline", description: "A model." },
});

describe("uniqueTemplateName", () => {
  it("numbers names that are taken", () => {
    expect(uniqueTemplateName("A", [])).toBe("A");
    expect(uniqueTemplateName("A", ["a", "A 2"])).toBe("A 3");
    expect(uniqueTemplateName("  ", [])).toBe("Template");
  });
});

describe("createProfileTemplate", () => {
  it("takes name, description and a copy of the model", () => {
    const source = model();
    const template = createProfileTemplate(source, [], ["Pipeline"]);
    source.nodes[0].data.label = "changed";
    expect(template.label).toBe("Pipeline 2");
    expect(template.description).toBe("A model.");
    expect(template.flowData.nodes[0].data.label).toBe("Optimizer");
    expect(template.flowData.nodes[0].selected).toBe(false);
    expect(template.flowData.edges).toHaveLength(1);
  });

  it("leaves out only code that the profile adds again", () => {
    const { flowData } = createProfileTemplate(model(), [block], []);
    expect(flowData.nodes[0].data).not.toHaveProperty("implementation");
    expect(flowData.nodes[1].data.implementation).toBe("own code");
    const inserted = withProfileBlockFields(flowData, {
      domainBlocks: { operators: { content: [block] } },
    });
    expect(inserted.nodes[0].data.implementation).toBe("y = 1");
  });

  it("reads exported user templates", () => {
    const template = createProfileTemplate(
      { name: "Mine", description: "", flowData: model() },
      [],
      [],
    );
    expect(template.label).toBe("Mine");
  });

  it("rejects files without a model and empty models", () => {
    expect(() => createProfileTemplate({ a: 1 }, [], [])).toThrow("not a model");
    expect(() => createProfileTemplate(null, [], [])).toThrow("not a model");
    expect(() =>
      createProfileTemplate({ nodes: [], edges: [] }, [], []),
    ).toThrow("empty");
  });
});
