import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  RESULTS_FORM_EXAMPLE,
  profileOfModel,
  rememberModelProfile,
  resultsFormProblem,
  withResultsForm,
} from "./resultsForm";

describe("resultsFormProblem", () => {
  it("accepts the example", () => {
    expect(resultsFormProblem(RESULTS_FORM_EXAMPLE)).toBeNull();
  });

  it("requires a form element", () => {
    expect(resultsFormProblem("<div>Results</div>")).toContain("<form>");
    expect(resultsFormProblem("<formula>")).not.toBeNull();
  });
});

describe("withResultsForm", () => {
  it("leaves the workflow unchanged without a usable form", () => {
    const unchanged = { xml: "<definitions/>", formFile: null };
    expect(withResultsForm("<definitions/>", undefined)).toEqual(unchanged);
    expect(withResultsForm("<definitions/>", "<div/>")).toEqual(unchanged);
  });
});

describe("profileOfModel", () => {
  const profiles = [{ name: "A" }, { name: "B" }];

  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
    });
    return () => vi.unstubAllGlobals();
  });

  it("finds the profile the model was transformed with", () => {
    rememberModelProfile("1", "A");
    expect(profileOfModel("1", profiles, "B")).toBe(profiles[0]);
  });

  it("uses the active profile for other models", () => {
    expect(profileOfModel("2", profiles, "B")).toBe(profiles[1]);
  });

  it("finds no profile for a model made without one", () => {
    rememberModelProfile("3", "standard");
    expect(profileOfModel("3", profiles, "B")).toBeUndefined();
  });
});
