/**
 * State that components see while they are rendered to static markup (see
 * panels/nodePreview.tsx). Zustand would otherwise give them the initial state.
 */
let staticState: unknown;

/** Renders with the given state of the store. Must be synchronous. */
export function withStaticState<T>(state: unknown, render: () => T): T {
  const previous = staticState;
  staticState = state;
  try {
    return render();
  } finally {
    staticState = previous;
  }
}

/** Wraps the state creator of a store so that static rendering uses withStaticState. */
export const supportStaticRendering = <T>(creator: T): T =>
  ((set: unknown, get: () => unknown, api: Record<string, unknown>) => {
    api.getServerState = () => staticState ?? get();
    return (creator as any)(set, get, api);
  }) as T;
