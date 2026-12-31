import { expect, it } from "vitest";
import { hasMixedRoles, mixedLabel, mixedOption } from "./mixedView";

const users = (...roles: (string | undefined)[]) =>
  roles.map((role) => (role ? { cursor: { role } } : {}));

it("is only active if beginners and experts work together", () => {
  expect(hasMixedRoles(users("explorer", "pioneer"))).toBe(true);
  expect(hasMixedRoles(users("Pioneer", undefined, "explorer"))).toBe(true);
  expect(hasMixedRoles(users("explorer", "explorer"))).toBe(false);
  expect(hasMixedRoles(users("pioneer"))).toBe(false);
  expect(hasMixedRoles([])).toBe(false);
});

it("uses the current level of a user who changed it", () => {
  const changed = { cursor: { role: "explorer", experienceLevel: "pioneer" } };
  expect(hasMixedRoles([changed, ...users("pioneer")])).toBe(false);
});

it("shows both terms", () => {
  expect(mixedLabel("Quantum State Name:", "Start State:")).toBe(
    "E: Start State / P: Quantum State Name:",
  );
  expect(mixedLabel("Basis (default Z)", "Direction (default Z)")).toBe(
    "E: Direction (default Z) / P: Basis",
  );
  expect(mixedLabel("Register", "Register")).toBe("Register");
  expect(mixedOption("GHZ", "All 0 or All 1 (GHZ)")).toBe(
    "All 0 or All 1 / GHZ",
  );
});
