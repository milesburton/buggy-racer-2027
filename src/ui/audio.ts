import type { Event } from "../engine/race.ts";

// Synthesised sounds: an engine note that follows speed, and short blips for events.
// Browsers only allow sound after a key press or tap, so `start` is called from one.

type Audio = {
  start: () => void;
  engine: (speedRatio: number, on: boolean) => void;
  play: (events: readonly Event[]) => void;
  toggleMute: () => boolean;
};

export const createAudio = (): Audio => {
  let ctx: AudioContext | undefined;
  let engineOsc: OscillatorNode | undefined;
  let engineGain: GainNode | undefined;
  let master: GainNode | undefined;
  let muted = false;

  const start = () => {
    // A context made before the browser saw a gesture starts suspended.
    if (ctx) {
      if (ctx.state === "suspended") void ctx.resume();
      return;
    }
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 700;
    engineOsc.connect(filter).connect(engineGain).connect(master);
    engineOsc.start();
  };

  const blip = (notes: readonly number[], type: OscillatorType, length: number, gain = 0.4) => {
    if (!ctx || !master || muted) return;
    const t0 = ctx.currentTime;
    for (const [i, f] of notes.entries()) {
      const o = (ctx as AudioContext).createOscillator();
      const g = (ctx as AudioContext).createGain();
      o.type = type;
      o.frequency.value = f;
      const t = t0 + i * length;
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + length);
      o.connect(g).connect(master as GainNode);
      o.start(t);
      o.stop(t + length);
    }
  };

  const noise = (length: number) => {
    if (!ctx || !master || muted) return;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * length), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // A fixed pattern is fine for a crash crunch and keeps the code free of Math.random.
    for (let i = 0; i < data.length; i++) data[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
    src.connect(g).connect(master);
    src.start();
  };

  return {
    start,
    engine: (ratio, on) => {
      if (!ctx || !engineOsc || !engineGain) return;
      engineOsc.frequency.setTargetAtTime(45 + ratio * 160, ctx.currentTime, 0.05);
      engineGain.gain.setTargetAtTime(on && !muted ? 0.18 : 0, ctx.currentTime, 0.1);
    },
    play: (events) => {
      for (const e of events) {
        if (e === "flag") blip([880, 1320], "square", 0.06, 0.25);
        else if (e === "flag-run") blip([523, 659, 784, 1047, 1319], "square", 0.08, 0.3);
        else if (e === "jump") blip([300, 450], "triangle", 0.08);
        else if (e === "land") blip([120], "triangle", 0.08);
        else if (e === "tip") blip([200, 160], "square", 0.07, 0.2);
        else if (e === "two-wheels") blip([330, 440, 550], "triangle", 0.07);
        else if (e === "gate") blip([784, 1175], "triangle", 0.06, 0.35);
        else if (e === "splash") noise(0.25);
        else if (e === "loop") blip([262, 330, 392, 523, 659, 784], "triangle", 0.14, 0.35);
        else if (e === "loop-done") blip([784, 988, 1319, 1568], "square", 0.08, 0.3);
        else if (e === "loop-fail") blip([523, 415, 330, 247, 185], "sawtooth", 0.14, 0.3);
        else if (e === "crash") noise(0.5);
        else if (e === "checkpoint") blip([659, 784, 988, 1319], "square", 0.09, 0.3);
        else if (e === "finish") blip([523, 659, 784, 1047, 784, 1047], "square", 0.12, 0.3);
        else if (e === "time-up") blip([392, 330, 262, 196], "triangle", 0.18, 0.4);
      }
    },
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
  };
};
