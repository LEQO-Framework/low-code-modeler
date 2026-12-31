import { useStore } from "@/config/store";

/** Records undo entries again after the given number of frames. */
export const resumeHistoryAfter = (frames = 4) => {
  if (frames === 0) useStore.setState({ isReplayingHistory: false });
  else requestAnimationFrame(() => resumeHistoryAfter(frames - 1));
};

/**
 * Records no undo entries for the next frames, so that replacing many nodes at once
 * stays one undo step.
 */
export const pauseHistory = () => {
  useStore.setState({ isReplayingHistory: true });
  resumeHistoryAfter();
};
