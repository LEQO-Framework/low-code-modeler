import { describe, expect, it } from "vitest";
import * as consts from "@/constants";
import { createNodeData } from "./nodeData";

describe("createNodeData", () => {
  it("fills the fields that every block has", () => {
    const data = createNodeData(
      { label: "Measurement", type: consts.MeasurementNode },
      null,
      "degree",
    );
    expect(data).toEqual({
      label: "Measurement",
      inputs: [],
      outputs: [],
      children: [],
      implementation: "",
      implementationType: "",
      uncomputeImplementationType: "",
      uncomputeImplementation: "",
      completionGuaranteed: false,
      compactOptions: [],
    });
  });

  it("copies the optional fields of a domain block", () => {
    const optional = {
      properties: [{ name: "capacity" }],
      constraints: [{ min: 0 }],
      mapping: [["a", "b"]],
      description: "A power line.",
      outputType: "number",
      icon: "data:image/png;base64,AAAA",
      isDataType: true,
      inputPorts: [{ name: "in" }],
      outputPorts: [{ name: "out" }],
      enumValues: ["low", "high"],
      operatorKind: "quantum",
    };
    const data = createNodeData(
      { label: "Power Line", type: consts.EditableNode, ...optional },
      null,
      "degree",
    );
    expect(data).toMatchObject(optional);
  });

  it("copies the implementation of a domain block, python by default", () => {
    const fields = {
      implementation: "# @output y\ny = 1",
      requirements: "numpy",
      literalType: "int",
      computedValues: { values: [] },
    };
    expect(
      createNodeData(
        { label: "Optimizer", type: consts.EditableNode, ...fields },
        null,
        "degree",
      ),
    ).toMatchObject({ ...fields, implementationLanguage: "python" });
  });

  it("gives only gates with an angle the preferred unit", () => {
    const gate = (label: string) =>
      createNodeData({ label, type: consts.GateNode }, null, "radian");
    expect(gate("RX(θ)").parameterType).toBe("radian");
    expect(gate("CRX(θ)").parameterType).toBe("radian");
    expect(gate("H")).not.toHaveProperty("parameterType");
  });

  it("turns a controlled-0 entry into the gate with its control value", () => {
    const data = createNodeData(
      {
        label: "CRX(θ) (Control 0)",
        type: consts.GateNode,
        data: { label: "CRX(θ)", controlValue: "0" },
      },
      null,
      "degree",
    );
    expect(data).toMatchObject({
      label: "CRX(θ)",
      controlValue: "0",
      parameterType: "degree",
    });
  });

  it("takes the ports of a plugin from its metadata", () => {
    const def = { label: "Quantum Clustering", type: consts.PluginNode };
    const input = { parameter: "entityPointsUrl" };
    const output = { name: "Clusters" };
    expect(
      createNodeData(
        def,
        {
          name: def.label,
          mockDataInputs: [input],
          mockDataOutputs: [output],
        },
        "degree",
      ),
    ).toMatchObject({
      pluginName: def.label,
      dataInputs: [input],
      dataOutputs: [output],
    });
    expect(createNodeData(def, null, "degree")).toMatchObject({
      dataInputs: [],
      dataOutputs: [],
    });
  });
});
