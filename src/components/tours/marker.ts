/**
 * Joyride highlights the wrong place if the target is inside a dialog that scrolls. The
 * tours therefore highlight an invisible marker, which lies exactly on top of the target
 * but outside of the dialog.
 */
const MARKER_ID = "tour-marker";

export const MARKER_SELECTOR = `#${MARKER_ID}`;

const place = (target: Element) => {
  let marker = document.getElementById(MARKER_ID);
  if (!marker) {
    marker = document.createElement("div");
    marker.id = MARKER_ID;
    marker.setAttribute("aria-hidden", "true");
    Object.assign(marker.style, {
      position: "fixed",
      pointerEvents: "none",
      zIndex: "-1",
    });
    document.body.appendChild(marker);
  }
  // Only the visible part, so that the text next to a long target stays on the screen.
  // Whole pixels, because fractions never compare equal to what the browser stores.
  const rect = target.getBoundingClientRect();
  const left = Math.round(Math.max(rect.left, 0));
  const top = Math.round(Math.max(rect.top, 0));
  const right = Math.round(Math.min(rect.right, window.innerWidth));
  const bottom = Math.round(Math.min(rect.bottom, window.innerHeight));
  const position = {
    left: `${left}px`,
    top: `${top}px`,
    width: `${Math.max(right - left, 1)}px`,
    height: `${Math.max(bottom - top, 1)}px`,
  };
  const hasMoved = Object.entries(position).some(
    ([key, value]) => marker.style.getPropertyValue(key) !== value,
  );
  if (hasMoved) Object.assign(marker.style, position);
  return hasMoved;
};

export const removeMarker = () => document.getElementById(MARKER_ID)?.remove();

/** Puts the marker on the target. Without a target there is no marker, so Joyride skips the step. */
export const markTarget = (selector: string) => {
  const target = document.querySelector(selector);
  if (target) place(target);
  else removeMarker();
};

/** Follows a target that moves or changes its size while its step is shown. */
export const followTarget = (selector: string) => {
  const target = document.querySelector(selector);
  // Joyride updates its position when the window is resized.
  if (target && place(target)) window.dispatchEvent(new Event("resize"));
};
