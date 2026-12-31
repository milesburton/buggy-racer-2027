import type { Point } from "./input.ts";
import { keyName } from "./input.ts";
import { heldPads, isPad, NO_PRESSES, type Pad, press, type Presses, release } from "./pads.ts";

type Handlers = {
  readonly key: (key: string) => void;
  /** A tap or click on the picture. */
  readonly tap: (p: Point) => void;
  /** A pad newly pressed. */
  readonly pad: (pad: Pad) => void;
  /** A push-button, by its place in the row. */
  readonly lamp: (place: number) => void;
  readonly sound: () => void;
  /** Any press or release, which browsers need before they will make a sound. */
  readonly gesture: () => void;
  /** The window lost focus or was hidden. */
  readonly away: () => void;
};

type Held = {
  readonly keys: () => ReadonlySet<string>;
  readonly pads: () => ReadonlySet<Pad>;
  readonly touched: () => boolean;
};

const unit = (v: number) => Math.min(1, Math.max(0, v));

const buttonOf = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>("button") : null;

const padOf = (target: Element | null): Pad | undefined => {
  const name = target?.closest<HTMLElement>("[data-pad]")?.dataset["pad"];
  return isPad(name) ? name : undefined;
};

const activates = (key: string) => key === "Enter" || key === " ";

/** Wires up the DOM events and reports what is being held. */
export const listen = (area: HTMLElement, picture: HTMLElement, on: Handlers): Held => {
  const keys = new Set<string>();
  let presses: Presses = NO_PRESSES;
  /** Which push-button each pointer went down on. */
  const downOn = new Map<number, HTMLElement>();
  let touched = window.matchMedia("(pointer: coarse)").matches;

  const pointFrom = (at: { clientX: number; clientY: number }): Point => {
    const r = picture.getBoundingClientRect();
    return {
      x: unit((at.clientX - r.left) / r.width),
      y: unit((at.clientY - r.top) / r.height),
    };
  };
  const hold = (id: number | string, pad: Pad | undefined) => {
    const fresh = pad !== undefined && !heldPads(presses).has(pad);
    presses = press(presses, id, pad);
    if (fresh) on.pad(pad);
  };
  const leave = () => {
    keys.clear();
    presses = NO_PRESSES;
    downOn.clear();
    on.away();
  };
  const push = (button: HTMLElement) => {
    const place = button.dataset["lamp"];
    if (place !== undefined) on.lamp(Number(place));
    else if (button.id === "sound") on.sound();
  };

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Enter on the help link follows it and nothing else.
    if (e.target instanceof HTMLAnchorElement && activates(e.key)) return;
    const button = buttonOf(e.target);
    // Enter and Space work the focused button, not the whole game.
    if (button && activates(e.key)) {
      on.gesture();
      const pad = padOf(button);
      if (!pad) return;
      e.preventDefault();
      if (!e.repeat) hold(`key:${e.key}`, pad);
      return;
    }
    if (e.key.startsWith("Arrow") || e.key === " ") e.preventDefault();
    keys.add(keyName(e.key));
    if (!e.repeat) on.key(e.key);
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(keyName(e.key));
    presses = release(presses, `key:${e.key}`);
  });
  window.addEventListener("blur", leave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) leave();
  });

  area.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    if (e.pointerType !== "mouse") touched = true;
    on.gesture();
    if (e.target === picture) on.tap(pointFrom(e));
    const button = buttonOf(e.target);
    if (!button) return;
    const pad = padOf(button);
    if (pad) hold(e.pointerId, pad);
    else downOn.set(e.pointerId, button);
  });
  // A finger may slide from one pad to the next, as it would on a real rocker.
  window.addEventListener("pointermove", (e) => {
    if (presses.has(e.pointerId))
      hold(e.pointerId, padOf(document.elementFromPoint(e.clientX, e.clientY)));
  });
  const lift = (e: PointerEvent, completed: boolean) => {
    on.gesture();
    presses = release(presses, e.pointerId);
    const button = downOn.get(e.pointerId);
    downOn.delete(e.pointerId);
    // Buttons answer here, not on click: a second finger never clicks.
    const under = document.elementFromPoint(e.clientX, e.clientY);
    if (completed && button && buttonOf(under) === button) push(button);
  };
  window.addEventListener("pointerup", (e) => lift(e, true));
  window.addEventListener("pointercancel", (e) => lift(e, false));
  // A click with no pointer behind it comes from the keyboard or a screen reader.
  area.addEventListener("click", (e) => {
    const button = buttonOf(e.target);
    if (!button || e.detail !== 0) return;
    const pad = padOf(button);
    if (pad) on.pad(pad);
    else push(button);
  });
  // The mouse leaves focus alone, so Space afterwards does not press the button again.
  area.addEventListener("mousedown", (e) => e.preventDefault());
  area.addEventListener("contextmenu", (e) => e.preventDefault());

  return { keys: () => keys, pads: () => heldPads(presses), touched: () => touched };
};
