import { expect, test } from "vitest";
import {
  classical_clustering,
  quantum_clustering,
} from "@/constants/exampleModels";
import { validateFileContents } from "./fileValidation";
import { validateModelStructure } from "./modelValidation";

/** Only loads inline data, so that the test needs no network. */
const fetchInline: typeof fetch = async (url, init) => {
  if (!String(url).startsWith("data:")) throw new Error(`downloads ${url}`);
  return fetch(url, init);
};

test.each([classical_clustering, quantum_clustering])(
  "the example $metadata.name contains usable data",
  async (model) => {
    expect(model.metadata.containsPlaceholder).toBe(false);
    expect(validateModelStructure(model).errors).toEqual([]);
    expect(await validateFileContents(model, fetchInline)).toEqual({
      errors: [],
      warnings: [],
    });
  },
);
