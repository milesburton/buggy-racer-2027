import './style.css';
import { createAudio } from './audio.ts';
import { drive } from './core/autopilot.ts';
import { buildCourse, saltpanSprint } from './core/course.ts';
import { type Controls, newRace, type Race, step } from './core/race.ts';
import { MAX_SPEED, TICKS_PER_SECOND } from './core/rules.ts';
import { drawRace, HEIGHT, loadSprites, text, WIDTH } from './render.ts';

type Mode = 'title' | 'racing' | 'over';

const BEST_KEY = 'buggy-racer-2027:best';

const screen = document.getElementById('screen') as HTMLCanvasElement;
screen.width = WIDTH;
screen.height = HEIGHT;
const g = screen.getContext('2d') as CanvasRenderingContext2D;
g.imageSmoothingEnabled = false;

const course = buildCourse(saltpanSprint);
const sprites = loadSprites();
const audio = createAudio();

let mode: Mode = 'title';
let race: Race = newRace(course);
let best = Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
let message = '';
let messageTicks = 0;
let carry = 0;
let last = performance.now();
let frames = 0;

const keys = new Set<string>();
const touch = { active: false, steer: 0 as -1 | 0 | 1, brake: false };

const controls = (): Controls => {
  const left = keys.has('ArrowLeft') || keys.has('a');
  const right = keys.has('ArrowRight') || keys.has('d');
  const steer: -1 | 0 | 1 =
    left && !right ? -1 : right && !left ? 1 : touch.active ? touch.steer : 0;
  return {
    throttle: keys.has('ArrowUp') || keys.has('w') || (touch.active && !touch.brake),
    brake: keys.has('ArrowDown') || keys.has('s') || touch.brake,
    steer,
  };
};

const say = (text: string, seconds = 1.2) => {
  message = text;
  messageTicks = Math.round(seconds * TICKS_PER_SECOND);
};

const startRace = () => {
  audio.start();
  race = newRace(course);
  mode = 'racing';
  say('GO!');
};

const toTitle = () => {
  mode = 'title';
  race = newRace(course);
};

const tick = () => {
  const input = mode === 'racing' ? controls() : drive(race);
  race = step(race, input);
  if (mode === 'title' && race.outcome !== 'racing') race = newRace(course);
  if (mode !== 'racing') return input;
  audio.play(race.events);
  for (const e of race.events) {
    if (e === 'checkpoint') say('EXTENDED TIME!');
    else if (e === 'flag-run') say('FLAG RUN BONUS!');
    else if (e === 'crash') say('CRASH!', 0.8);
  }
  if (race.outcome !== 'racing') {
    mode = 'over';
    if (race.score > best) {
      best = race.score;
      localStorage.setItem(BEST_KEY, String(best));
    }
  }
  return input;
};

const drawTitle = () => {
  g.fillStyle = 'rgba(16,16,24,0.55)';
  g.fillRect(0, 44, WIDTH, 92);
  text(g, 'BUGGY RACER', WIDTH / 2, 52, '#f8d028', 4, 'centre');
  text(g, '2027', WIDTH / 2, 78, '#e8701c', 4, 'centre');
  if ((frames >> 5) % 2 === 0)
    text(g, 'PRESS ENTER OR TAP TO RACE', WIDTH / 2, 108, '#f8f8f8', 1, 'centre');
  text(g, 'ARROWS OR WASD   M SOUND', WIDTH / 2, 122, '#b4b4be', 1, 'centre');
};

const drawOver = () => {
  g.fillStyle = 'rgba(16,16,24,0.7)';
  g.fillRect(0, 50, WIDTH, 96);
  const won = race.outcome === 'finished';
  text(g, won ? 'FINISHED!' : 'TIME UP', WIDTH / 2, 58, won ? '#48b83c' : '#d82828', 4, 'centre');
  text(g, `SCORE ${race.score}`, WIDTH / 2, 88, '#f8f8f8', 2, 'centre');
  text(g, `FLAGS ${race.flags}`, WIDTH / 2, 104, '#f8d028', 1, 'centre');
  if (race.score >= best && race.score > 0)
    text(g, 'NEW BEST!', WIDTH / 2, 114, '#e8701c', 1, 'centre');
  text(g, 'PRESS ENTER OR TAP', WIDTH / 2, 128, '#b4b4be', 1, 'centre');
};

const frame = (now: number) => {
  carry += Math.min(0.25, (now - last) / 1000) * TICKS_PER_SECOND;
  last = now;
  frames++;
  let input: Controls = controls();
  while (carry >= 1) {
    input = tick();
    carry -= 1;
    if (messageTicks > 0 && --messageTicks === 0) message = '';
  }
  audio.engine(race.speed / MAX_SPEED, mode === 'racing');
  drawRace(g, sprites, race, input.steer, {
    best,
    message: mode === 'racing' ? message : '',
    flash: (frames >> 3) % 2 === 0,
  });
  if (mode === 'title') drawTitle();
  if (mode === 'over') drawOver();
  requestAnimationFrame(frame);
};

const advance = () => {
  if (mode === 'title') startRace();
  else if (mode === 'over') toTitle();
};

window.addEventListener('keydown', (e) => {
  if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault();
  keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  if (e.key === 'Enter' || e.key === ' ') advance();
  if (e.key === 'm' || e.key === 'M') audio.toggleMute();
});
window.addEventListener('keyup', (e) =>
  keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key),
);
window.addEventListener('blur', () => keys.clear());

// Touch: hold anywhere to drive; the left and right thirds steer, two fingers brake.
const fromTouches = (e: TouchEvent) => {
  const r = screen.getBoundingClientRect();
  const t = e.touches[0];
  touch.active = e.touches.length > 0;
  touch.brake = e.touches.length > 1;
  if (!t) return;
  const third = (t.clientX - r.left) / r.width;
  touch.steer = third < 1 / 3 ? -1 : third > 2 / 3 ? 1 : 0;
};
screen.addEventListener(
  'touchstart',
  (e) => {
    e.preventDefault();
    if (mode !== 'racing') {
      advance();
      return;
    }
    fromTouches(e);
  },
  { passive: false },
);
screen.addEventListener('touchmove', (e) => (e.preventDefault(), fromTouches(e)), {
  passive: false,
});
screen.addEventListener('touchend', fromTouches);
screen.addEventListener('click', () => {
  if (mode !== 'racing') advance();
});

requestAnimationFrame(frame);
