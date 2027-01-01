import { CARDS } from "./cards.ts";
import { LAMPS, type Pad, padLabel, PADS } from "./pads.ts";
import { lettering, WHEEL_PARTS, WHEEL_SIZE, wheelPart } from "./pixels.ts";
import type { Mode } from "./session.ts";

// Dresses the buttons around the screen and keeps their lamps, labels and wheel up to date.

type Cabinet = {
  readonly show: (mode: Mode, lit: ReadonlySet<Pad>, muted: boolean) => void;
};

const svg = (box: string, paths: string): string =>
  `<svg viewBox="${box}" shape-rendering="crispEdges" aria-hidden="true">${paths}</svg>`;

const word = (s: string): string => {
  const { d, width } = lettering(s);
  return svg(`0 0 ${width} 5`, `<path d="${d}"/>`);
};

const set = (el: Element, name: string, value: string) => {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
};

export const createCabinet = (root: ParentNode): Cabinet => {
  const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const wheel = find("#wheel");
  wheel.innerHTML = svg(
    `0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`,
    WHEEL_PARTS.map((p) => `<path class="${p}" d="${wheelPart(p)}"/>`).join("")
  );
  for (const el of root.querySelectorAll<HTMLElement>("[data-word]"))
    el.innerHTML = word(el.dataset["word"]!);
  for (const [name, card] of Object.entries(CARDS)) {
    const el = find(`[data-card="${name}"]`);
    el.setAttribute("aria-label", card.label);
    el.innerHTML = card.html;
  }
  const pads = PADS.map((pad) => [pad, find(`[data-pad="${pad}"]`)] as const);
  const lamps = [...root.querySelectorAll<HTMLButtonElement>("[data-lamp]")];
  const sound = find("#sound");
  let shown = "";

  const relabel = (mode: Mode, muted: boolean) => {
    for (const [pad, el] of pads) set(el, "aria-label", padLabel(pad, mode));
    for (const [i, el] of lamps.entries()) {
      const lamp = LAMPS[mode][i];
      el.hidden = !lamp;
      if (!lamp) continue;
      set(el, "aria-label", lamp.label);
      el.innerHTML = word(lamp.text);
    }
    set(sound, "aria-pressed", String(!muted));
    sound.innerHTML = word(muted ? "MUTED" : "SOUND");
  };

  return {
    show: (mode, lit, muted) => {
      for (const [pad, el] of pads) set(el, "data-lit", String(lit.has(pad)));
      set(wheel, "data-turn", String(Number(lit.has("right")) - Number(lit.has("left"))));
      if (shown === `${mode} ${muted}`) return;
      shown = `${mode} ${muted}`;
      relabel(mode, muted);
    },
  };
};
