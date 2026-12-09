import { useMemo, useCallback, useEffect, useRef, useState } from "react";
import Joyride, { ACTIONS, CallBackProps, EVENTS, STATUS } from "react-joyride";
import { Origin, tours, TourEnv, TourId, TourStep } from "./registry";
import { onStartTour } from "./tourstore";

const STORAGE_KEY = "toursCompleted";

const waitFor = (selector: string, timeout = 3000) =>
  new Promise<void>((resolve, reject) => {
    if (document.querySelector(selector)) return resolve();
    const obs = new MutationObserver(() => {
      if (document.querySelector(selector)) { obs.disconnect(); resolve(); }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { obs.disconnect(); reject(new Error(`timeout ${selector}`)); }, timeout);
  });

export const loadCompleted = () =>
  new Set<TourId>(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"));

const stepsFor = (id: TourId, mainSteps: TourStep[]) =>
  id === "main" ? mainSteps : tours[id].steps;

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

  const endTour = useCallback((markDone: boolean) => {
    const id = activeRef.current;
    if (!id) return;
    activeRef.current = null;
    setRun(false);
    setActiveTour(null);

    const { env, onMainTourEnd } = latest.current;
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
      const { env, mainSteps } = latest.current;

      if (id !== "main") env.openModal(id); // no-op if it is already open
      const ready = tours[id].readySelector;
      if (ready) {
        try {
          await waitFor(ready);
        } catch {
          console.warn(`Tour "${id}" not started: ${ready} never appeared`);
          return;
        }
      }

      // `before` of step 0 is not triggered by Joyride, so run it here.
      await stepsFor(id, mainSteps)[0]?.before?.(env);

      activeRef.current = id;
      setActiveTour(id);
      setStepIndex(0);
      setRun(true);
    },
    [endTour],
  );

  // Register once; startTour is stable because it only reads refs.
  useEffect(() => onStartTour(startTour), [startTour]);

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
      const steps = stepsFor(id, latest.current.mainSteps);
      const next = index + (action === ACTIONS.PREV ? -1 : 1);
      if (next >= steps.length) {
        endTour(true);
        return;
      }
      const step = steps[next];
      if (step?.before) {
        setRun(false); // pause while the UI changes
        await step.before(latest.current.env);
        if (typeof step.target === "string") await waitFor(step.target).catch(() => {});
        setRun(true);
      }
      setStepIndex(next);
    }
  };

  // Hand Joyride a stable array without the `before` functions, built once per tour.
  const joyrideSteps = useMemo(
    () =>
      activeTour
        ? stepsFor(activeTour, latest.current.mainSteps).map(({ before: _before, ...s }) => s)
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