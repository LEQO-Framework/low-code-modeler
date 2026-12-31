import { afterEach, expect, test, vi } from "vitest";

const setState = vi.hoisted(() => vi.fn());
vi.mock("@/config/store", () => ({ useStore: { setState } }));

import { pauseHistory } from "./pauseHistory";

afterEach(() => vi.unstubAllGlobals());

test("the history is paused for four frames", () => {
  const frames: (() => void)[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: () => void) =>
    frames.push(callback),
  );
  pauseHistory();
  expect(setState).toHaveBeenLastCalledWith({ isReplayingHistory: true });
  for (let i = 0; i < 4; i++) {
    expect(setState).toHaveBeenCalledTimes(1);
    frames.shift()!();
  }
  expect(setState).toHaveBeenLastCalledWith({ isReplayingHistory: false });
  expect(frames).toHaveLength(0);
});
