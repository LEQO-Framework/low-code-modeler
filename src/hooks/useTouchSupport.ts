import { RefObject, useEffect, useState } from "react";

const COARSE_POINTER_QUERY = "(any-pointer: coarse)";

/**
 * True when the device has a touch screen (phone, tablet, touch laptop). Used to make
 * touch targets larger and to show touch-only controls.
 */
export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(
    () =>
      typeof window !== "undefined" &&
      !!window.matchMedia?.(COARSE_POINTER_QUERY).matches,
  );

  useEffect(() => {
    const query = window.matchMedia?.(COARSE_POINTER_QUERY);
    if (!query) return;
    const onChange = (event: MediaQueryListEvent) => setCoarse(event.matches);
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);

  return coarse;
}

/**
 * Opens context menus by touch: holding a finger still on an element for `delay` ms
 * fires a `contextmenu` event there, like a right click. Android fires its own
 * contextmenu on a long press, iOS does not; a native one cancels ours so the menu
 * does not open twice. The click that some browsers fire when the finger is lifted
 * is swallowed, because it would close the menu again.
 */
export function useLongPressContextMenu(
  ref: RefObject<HTMLElement>,
  delay = 550,
) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    let timer: number | undefined;
    let press: { x: number; y: number; target: EventTarget | null } | null =
      null;
    let swallowClickUntil = 0;

    const cancel = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
      press = null;
    };

    const onPointerDown = (event: PointerEvent) => {
      // a second finger (pinch zoom) cancels the long press
      if (event.pointerType !== "touch" || !event.isPrimary) {
        cancel();
        return;
      }
      cancel();
      press = { x: event.clientX, y: event.clientY, target: event.target };
      timer = window.setTimeout(() => {
        if (!press?.target) return;
        const { x, y, target } = press;
        cancel();
        swallowClickUntil = Date.now() + 800;
        navigator.vibrate?.(15);
        target.dispatchEvent(
          new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y,
            screenX: x,
            screenY: y,
            button: 2,
          }),
        );
      }, delay);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) {
        cancel();
      }
    };

    const onNativeContextMenu = (event: MouseEvent) => {
      if (event.isTrusted && press) {
        cancel();
        swallowClickUntil = Date.now() + 800;
      }
    };

    const onClick = (event: MouseEvent) => {
      if (Date.now() < swallowClickUntil) {
        event.stopPropagation();
        event.preventDefault();
        swallowClickUntil = 0;
      }
    };

    element.addEventListener("pointerdown", onPointerDown, true);
    element.addEventListener("pointermove", onPointerMove, true);
    element.addEventListener("pointerup", cancel, true);
    element.addEventListener("pointercancel", cancel, true);
    element.addEventListener("contextmenu", onNativeContextMenu, true);
    element.addEventListener("click", onClick, true);
    return () => {
      cancel();
      element.removeEventListener("pointerdown", onPointerDown, true);
      element.removeEventListener("pointermove", onPointerMove, true);
      element.removeEventListener("pointerup", cancel, true);
      element.removeEventListener("pointercancel", cancel, true);
      element.removeEventListener("contextmenu", onNativeContextMenu, true);
      element.removeEventListener("click", onClick, true);
    };
  }, [ref, delay]);
}
