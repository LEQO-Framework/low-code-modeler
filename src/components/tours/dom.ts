/** Helpers for tour steps that operate the real UI. */

export const waitFor = (selector: string, timeout = 3000) =>
  new Promise<void>((resolve, reject) => {
    if (document.querySelector(selector)) return resolve();
    const obs = new MutationObserver(() => {
      if (document.querySelector(selector)) {
        clearTimeout(timer);
        obs.disconnect();
        resolve();
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    const timer = setTimeout(() => {
      obs.disconnect();
      reject(new Error(`timeout ${selector}`));
    }, timeout);
  });

export const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export const tourTarget = (name: string) => `[data-tour="${name}"]`;

export const findTarget = (name: string) =>
  document.querySelector<HTMLElement>(tourTarget(name));

/** Clicks an element if it exists and gives React time to render the result. */
export const clickTarget = async (name: string) => {
  findTarget(name)?.click();
  await wait(50);
};
