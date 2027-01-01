import { useMemo, useCallback, useEffect, useRef, useState } from "react";
import Joyride, { ACTIONS, CallBackProps, EVENTS, STATUS } from "react-joyride";
import { Origin, tours, TourEnv, TourId, TourStep } from "./registry";
import { waitFor } from "./dom";
import { followTarget, MARKER_SELECTOR, markTarget, removeMarker } from "./marker";
import { onStartTour } from "./tourstore";

const STORAGE_KEY = "toursCompleted";

export const loadCompleted = () =>
  new Set<TourId>(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"));

const stepsFor = (id: TourId, mainSteps: TourStep[]) =>
  id === "main" ? mainSteps : tours[id].steps;

/** Scrolls the target of a step into view and marks it. */
const showTarget = async (step: TourStep, timeout: number) => {
  const selector = String(step.target);
  await waitFor(selector, timeout).catch(() => undefined);
  if (step.placement !== "center") {
    document
      .querySelector(selector)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  markTarget(selector);
};

interface Props {
  env: TourEnv;
  mainSteps: TourStep[]; 
  onMainTourEnd: () => void;
}

export function TourRunner(props: Props) {
  // Always read the newest props. App re-creates env/mainSteps on every render,
  // and the `before` hooks must see the current App state, not the first render's.
  const latest = useRef(props);
  latest.current = props;

  const [activeTour, setActiveTour] = useState<TourId | null>(null);
  const [run, setRun] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const activeRef = useRef<TourId | null>(null); 
  const origin = useRef<Origin>("menu");
  const isMoving = useRef(false);

  const endTour = useCallback((markDone: boolean) => {
    const id = activeRef.current;
    if (!id) return;
    activeRef.current = null;
    removeMarker();
    setRun(false);
    setActiveTour(null);

    const { env, onMainTourEnd } = latest.current;
    tours[id].cleanup?.(env, origin.current);
    if (id === "main") onMainTourEnd();
    // Close the modal only if we opened it. If the user clicked "?", leave it open.
    else if (origin.current !== "modal") env.closeModal(id);

    if (markDone) {
      const done = loadCompleted();
      done.add(id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...done]));
    }
  }, []);

  const startTour = useCallback(
    async (id: TourId, o: Origin = "menu") => {
      endTour(o === "hub"); // e.g. jumping from the main tour's last step into a sub-tour
      origin.current = o;
      await tours[id].prepare?.(latest.current.env);
      const { env, mainSteps } = latest.current;

      if (id !== "main") env.openModal(id); // no-op if it is already open
      const ready = tours[id].readySelector;
      if (ready) {
        try {
          await waitFor(ready);
        } catch {
          console.warn(`Tour "${id}" not started: ${ready} never appeared`);
          tours[id].cleanup?.(latest.current.env, o);
          return;
        }
      }

      // `before` of step 0 is not triggered by Joyride, so run it here.
      const firstStep = stepsFor(id, mainSteps)[0];
      await firstStep.before?.(env);
      await showTarget(firstStep, 3000);

      activeRef.current = id;
      setActiveTour(id);
      setStepIndex(0);
      setRun(true);
    },
    [endTour],
  );

  // Register once; startTour is stable because it only reads refs.
  useEffect(() => onStartTour(startTour), [startTour]);

  const goTo = async (next: number) => {
    const id = activeRef.current;
    if (!id || isMoving.current) return;
    const steps = stepsFor(id, latest.current.mainSteps);
    if (next >= steps.length) {
      endTour(true);
      return;
    }
    const step = steps[next];
    isMoving.current = true;
    if (step.before) setRun(false); // pause while the UI changes
    try {
      await step.before?.(latest.current.env);
      await showTarget(step, step.before ? 3000 : 0);
    } finally {
      isMoving.current = false;
    }
    if (activeRef.current !== id) return; // ended in the meantime
    setRun(true);
    setStepIndex(next);
  };

  const handle = async (data: CallBackProps) => {
    const { action, index, type, status } = data;
    const id = activeRef.current;
    if (!id) return;

    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      endTour(status === STATUS.FINISHED);
      return;
    }
    if (action === ACTIONS.CLOSE) {
      endTour(false);
      return;
    }

    if (type === EVENTS.STEP_AFTER || type === EVENTS.TARGET_NOT_FOUND) {
      await goTo(index + (action === ACTIONS.PREV ? -1 : 1));
    }
  };

  useEffect(() => {
    if (!activeTour || !run) return;
    const step = stepsFor(activeTour, latest.current.mainSteps)[stepIndex];
    const timer = setInterval(() => followTarget(String(step.target)), 150);
    return () => clearInterval(timer);
  }, [activeTour, run, stepIndex]);

  // Steps where the user does something continue on their own.
  useEffect(() => {
    if (!activeTour || !run) return;
    const isDone = stepsFor(activeTour, latest.current.mainSteps)[stepIndex]?.isDone;
    if (!isDone) return;
    const timer = setInterval(() => {
      if (!isDone()) return;
      clearInterval(timer);
      void goTo(stepIndex + 1);
    }, 150);
    return () => clearInterval(timer);
  }, [activeTour, run, stepIndex]);

  // Hand Joyride a stable array without our own fields, built once per tour.
  const joyrideSteps = useMemo(
    () =>
      activeTour
        ? stepsFor(activeTour, latest.current.mainSteps).map(
            // The tour was started on purpose, so skip the pulsing dot before the first step.
            ({ before: _before, isDone: _isDone, ...s }) => ({
              ...s,
              disableBeacon: true,
              target: MARKER_SELECTOR,
              disableScrolling: true, // done by showTarget
            }),
          )
        : [],
    [activeTour],
  );

  if (!activeTour) return null;

  return (
    <Joyride
      key={activeTour} // fresh internal state per tour
      steps={joyrideSteps}
      run={run}
      stepIndex={stepIndex}
      continuous
      showSkipButton
      showProgress
      callback={handle}
      styles={{ options: { primaryColor: "#007bff", zIndex: 10000 } }}
    />
  );
}