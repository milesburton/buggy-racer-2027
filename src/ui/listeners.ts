import type { Point } from "./input.ts";
import { keyName } from "./input.ts";

type Handlers = {
  readonly key: (key: string) => void;
  readonly tap: (p: Point) => void;
  /** The window lost focus or was hidden. */
  readonly away: () => void;
};

type Held = {
  readonly keys: () => ReadonlySet<string>;
  readonly fingers: () => readonly Point[];
  readonly touched: () => boolean;
};

const unit = (v: number) => Math.min(1, Math.max(0, v));

/** Wires up the DOM events and reports what is being held. */
export const listen = (area: HTMLElement, picture: HTMLElement, on: Handlers): Held => {
  const keys = new Set<string>();
  let fingers: readonly Point[] = [];
  let touched = false;

  const pointFrom = (at: { clientX: number; clientY: number }): Point => {
    const r = picture.getBoundingClientRect();
    return {
      x: unit((at.clientX - r.left) / r.width),
      y: unit((at.clientY - r.top) / r.height),
    };
  };
  const release = () => {
    keys.clear();
    fingers = [];
  };
  const leave = () => {
    release();
    on.away();
  };

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.startsWith("Arrow") || e.key === " ") e.preventDefault();
    keys.add(keyName(e.key));
    if (!e.repeat) on.key(e.key);
  });
  window.addEventListener("keyup", (e) => keys.delete(keyName(e.key)));
  window.addEventListener("blur", leave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
  });

  const follow = (e: TouchEvent) => {
    e.preventDefault();
    fingers = Array.from(e.touches, pointFrom);
  };
  area.addEventListener(
    "touchstart",
    (e) => {
      touched = true;
      follow(e);
      const [first] = Array.from(e.changedTouches, pointFrom);
      if (first) on.tap(first);
    },
    { passive: false }
  );
  area.addEventListener("touchmove", follow, { passive: false });
  area.addEventListener("touchend", follow, { passive: false });
  area.addEventListener("touchcancel", follow, { passive: false });
  area.addEventListener("click", (e) => on.tap(pointFrom(e)));

  return { keys: () => keys, fingers: () => fingers, touched: () => touched };
};
