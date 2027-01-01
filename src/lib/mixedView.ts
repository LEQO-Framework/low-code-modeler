import { useSyncExternalStore } from "react";
import { awareness } from "@/yjs";

interface UserState {
  cursor?: { role?: string; experienceLevel?: string };
}

/** Whether beginners (explorer) and experts (pioneer) work on the model together. */
export function hasMixedRoles(states: Iterable<UserState>): boolean {
  const roles = new Set<string | undefined>();
  for (const { cursor } of states) {
    roles.add((cursor?.experienceLevel ?? cursor?.role)?.toLowerCase());
  }
  return roles.has("explorer") && roles.has("pioneer");
}

const subscribe = (onChange: () => void) => {
  awareness?.on("change", onChange);
  return () => awareness?.off("change", onChange);
};

const isMixed = () =>
  hasMixedRoles((awareness?.getStates().values() ?? []) as Iterable<UserState>);

/** Mixed view: all users see the terms of beginners and experts, so they can talk about them. */
export const useMixedView = () => 
  useSyncExternalStore(subscribe, isMixed, isMixed);

const withoutNote = (text: string) =>
  text.replace(/:$/, "").replace(/\s*\([^()]*\)$/, "");

/** Both terms for a field, e.g. "E: Start State / P: Quantum State Name:". */
export function mixedLabel(expert: string, beginner: string): string {
  if (expert === beginner) return expert;
  const colon = expert.endsWith(":") ? ":" : "";
  return `E: ${beginner.replace(/:$/, "")} / P: ${withoutNote(expert)}${colon}`;
}

/** Both terms for an entry of a list, as short as possible. */
export const mixedOption = (expert: string, beginner: string) =>
  expert === beginner
    ? expert
    : `${withoutNote(beginner)} / ${withoutNote(expert)}`;

export const MIXED_VIEW_LEGEND =
  "E = Explorer, the simple term for beginners. P = Pioneer, the technical term for experts.";
