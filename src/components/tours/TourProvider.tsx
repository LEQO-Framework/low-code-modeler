import { createContext, useCallback, useContext, useRef, useState } from "react";
import Joyride, { ACTIONS, CallBackProps, EVENTS, STATUS } from "react-joyride";
import { tours, TourEnv, TourId } from "./registry";

type Origin = "hub" | "modal" | "url" | "menu";

interface TourCtx {
  startTour: (id: TourId, origin?: Origin) => void;
  activeTour: TourId | null;
  completed: Set<TourId>;
}
const Ctx = createContext<TourCtx | null>(null);
export const useTour = () => useContext(Ctx)!;

const waitFor = (selector: string, timeout = 3000) =>
  new Promise<void>((resolve, reject) => {
    if (document.querySelector(selector)) return resolve();
    const obs = new MutationObserver(() => {
      if (document.querySelector(selector)) { obs.disconnect(); resolve(); }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { obs.disconnect(); reject(new Error(`timeout ${selector}`)); }, timeout);
  });

const loadCompleted = () =>
  new Set<TourId>(JSON.parse(localStorage.getItem("toursCompleted") ?? "[]"));

export function TourProvider({
  env,
  onMainTourEnd,
  children,
}: {
  env: TourEnv;
  onMainTourEnd: () => void; // your current "finished/skipped" cleanup
  children: React.ReactNode;
}) {
  const [activeTour, setActiveTour] = useState<TourId | null>(null);
  const [run, setRun] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [completed, setCompleted] = useState(loadCompleted);
  const origin = useRef<Origin>("menu");

  const def = activeTour ? tours[activeTour] : null;

  const endTour = useCallback((markDone: boolean) => {
    if (!activeTour) return;
    setRun(false);
    if (activeTour === "main") onMainTourEnd();
    // Close the modal only if we opened it. If the user clicked "?", leave it open.
    else if (origin.current !== "modal") env.closeModal(activeTour);
    if (markDone) {
      setCompleted((prev) => {
        const next = new Set(prev).add(activeTour);
        localStorage.setItem("toursCompleted", JSON.stringify([...next]));
        return next;
      });
    }
    setActiveTour(null);
  }, [activeTour, env, onMainTourEnd]);

  const startTour = useCallback(async (id: TourId, o: Origin = "menu") => {
    if (activeTour) endTour(false);          // e.g. jumping from the main tour's hub step
    origin.current = o;
    const t = tours[id];
    if (id !== "main") env.openModal(id);    // idempotent: no-op if already open
    if (t.readySelector) {
      try { await waitFor(t.readySelector); } catch { return; }
    }
    setActiveTour(id);
    setStepIndex(0);
    setRun(true);
  }, [activeTour, endTour, env]);

  const handle = async (data: CallBackProps) => {
    const { action, index, type, status } = data;

    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      endTour(status === STATUS.FINISHED);
      return;
    }
    if (action === ACTIONS.CLOSE) { endTour(false); return; }

    if (type === EVENTS.STEP_AFTER || type === EVENTS.TARGET_NOT_FOUND) {
      const next = index + (action === ACTIONS.PREV ? -1 : 1);
      const step = def?.steps[next];
      if (step?.before) {
        setRun(false);                       // pause while the UI changes
        await step.before(env);
        if (typeof step.target === "string") await waitFor(step.target).catch(() => {});
        setRun(true);
      }
      setStepIndex(next);
    }
  };

  return (
    <Ctx.Provider value={{ startTour, activeTour, completed }}>
      {children}
      {def && (
        <Joyride
          key={def.id}                       // fresh internal state per tour
          steps={def.steps}
          run={run}
          stepIndex={stepIndex}
          continuous
          showSkipButton
          showProgress
          callback={handle}
          styles={{ options: { primaryColor: "#007bff", zIndex: 10000 } }}
        />
      )}
    </Ctx.Provider>
  );
}