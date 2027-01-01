// Pixel art for Buggy Racer 2027, all drawn for this game. Each sprite is rows of palette letters;
// '.' is transparent. The font is a 3x5 pixel alphabet.

export const PALETTE: Record<string, string> = {
  K: "#101018",
  D: "#34343c",
  G: "#80808c",
  g: "#b4b4be",
  W: "#f8f8f8",
  Y: "#f8d028",
  O: "#e8701c",
  R: "#d82828",
  L: "#ff5050",
  B: "#2858d8",
  N: "#6c4020",
  n: "#a46430",
  E: "#1e7a2a",
  e: "#48b83c",
  S: "#d8a860",
  s: "#b07c3c",
};

/** The player's buggy from behind: roll cage, red helmet, fat rear tyres. */
export const BUGGY = [
  "..........KKKKKKKKKKKK..........",
  "..........K....RRRR..K..........",
  "..........K...RRWWRR.K..........",
  "..........K...RRRRRR.K..........",
  "...YYYYYYYYYYYYYYYYYYYYYYYYYY...",
  "..YOOOOOOOOOOOOOOOOOOOOOOOOOOY..",
  "KKKKKKYYYYYYYYYYYYYYYYYYYYKKKKKK",
  "KDDDDKYLLYYYYYYYYYYYYYYLLYKDDDDK",
  "KDGGDKYLLYYYYGGGGGGYYYYLLYKDGGDK",
  "KDDDDKOOOOOOOGKKKKGOOOOOOOKDDDDK",
  "KDGGDK.......GKKKKG.......KDGGDK",
  "KDDDDK.........KK.........KDDDDK",
  "KDGGDK....................KDGGDK",
  "KDDDDK....................KDDDDK",
  ".KKKK......................KKKK.",
];

/** A side ramp: one wheel up it and the buggy is on two. */
export const KICKER = [
  "...........KK",
  ".........KKnK",
  ".......KKnnnK",
  ".....KKnnYnnK",
  "...KKnnnYnNNK",
  ".KKnnYnnNNNNK",
  "KnnnYnNNNNNNK",
  "KKKKKKKKKKKKK",
];

/** A pennant on a pole; 'C' is replaced by the flag's colour. */
export const FLAG = [
  "GCCCCCC.",
  "GCCCCCCC",
  "GCCCCCCC",
  "GCCCCCC.",
  "GCCCC...",
  "G.......",
  "G.......",
  "G.......",
  "G.......",
  "G.......",
  "G.......",
  "G.......",
  "G.......",
  "G.......",
  "G.......",
  "K.......",
];

export const FLAG_COLOURS = ["#d82828", "#f8d028", "#2858d8", "#f8f8f8", "#48b83c"] as const;

export const ROCK = [
  "...GGGG.....",
  ".GGgGGGGG...",
  "GGgGGGGGGGG.",
  "GGGGGGGGGDGG",
  "GGGGGGGGDDGG",
  ".DGGGGGDDDD.",
  "..DDDDDDDD..",
];

export const CACTUS = [
  "....EE......",
  "...EeeE.....",
  "...EeeE.....",
  "...EeeE..E..",
  "E..EeeE.EeE.",
  "EeEEeeE.EeE.",
  "EeEEeeEEEeE.",
  "EeEEeeEEEE..",
  ".EEEeeE.....",
  "...EeeE.....",
  "...EeeE.....",
  "...EeeE.....",
  "...EeeE.....",
  "...EeeE.....",
  "..sSSSSs....",
];

export const SIGN = [
  ".......KK.......",
  "......KYYK......",
  ".....KYYYYK.....",
  "....KYYKKYYK....",
  "...KYYYKKYYYK...",
  "..KYYYYKKYYYYK..",
  ".KYYYYYKKYYYYYK.",
  "KYYYYYYYYYYYYYYK",
  ".KYYYYYKKYYYYYK.",
  "..KYYYYYYYYYYK..",
  "...KYYYYYYYYK...",
  "....KYYYYYYK....",
  ".....KYYYYK.....",
  "......KYYK......",
  ".......KK.......",
  ".......GG.......",
  ".......GG.......",
  ".......GG.......",
  ".......DD.......",
];

const rows = (w: number, h: number, pixel: (x: number, y: number) => string): readonly string[] =>
  Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => pixel(x, y)).join(""));

/** A shaded half-ellipse, lit from the top left. */
export const BOULDER = rows(22, 18, (x, y) => {
  const dx = (x + 0.5 - 11) / 11;
  const dy = (y + 0.5 - 18) / 18;
  if (dx * dx + dy * dy > 1) return ".";
  const light = -dx * 0.6 - dy * 0.8;
  return light > 0.75 ? "S" : light > 0.2 ? "n" : light > -0.3 ? "N" : "K";
});

const logEnd = `.${"N".repeat(42)}.`;
const logBody = `s${"n".repeat(42)}s`;
export const LOG = [logEnd, logBody, `s${"Nn".repeat(21)}s`, logBody, logEnd];

const BLOBS = [
  [11, 8, 8],
  [6, 13, 6],
  [16, 13, 6],
] as const;

/** A round-headed tree: centred trunk, canopy lit from the top left. */
export const TREE = rows(22, 34, (x, y) => {
  const inside = BLOBS.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
  if (!inside) {
    if (y < 16 || x < 9 || x > 12) return ".";
    return x === 9 ? "N" : "n";
  }
  const shade = x - 11 + (y - 11) * 1.6 + ((x + y) % 2) * 3;
  return shade < -4 ? "e" : "E";
});

const GLYPHS: Record<string, string> = {
  A: "###/#.#/###/#.#/#.#",
  B: "##./#.#/##./#.#/##.",
  C: "###/#../#../#../###",
  D: "##./#.#/#.#/#.#/##.",
  E: "###/#../##./#../###",
  F: "###/#../##./#../#..",
  G: "###/#../#.#/#.#/###",
  H: "#.#/#.#/###/#.#/#.#",
  I: "###/.#./.#./.#./###",
  J: "..#/..#/..#/#.#/###",
  K: "#.#/#.#/##./#.#/#.#",
  L: "#../#../#../#../###",
  M: "#.#/###/###/#.#/#.#",
  N: "##./#.#/#.#/#.#/#.#",
  O: "###/#.#/#.#/#.#/###",
  P: "###/#.#/###/#../#..",
  Q: "###/#.#/#.#/###/..#",
  R: "##./#.#/##./#.#/#.#",
  S: "###/#../###/..#/###",
  T: "###/.#./.#./.#./.#.",
  U: "#.#/#.#/#.#/#.#/###",
  V: "#.#/#.#/#.#/#.#/.#.",
  W: "#.#/#.#/###/###/#.#",
  X: "#.#/#.#/.#./#.#/#.#",
  Y: "#.#/#.#/.#./.#./.#.",
  Z: "###/..#/.#./#../###",
  "0": "###/#.#/#.#/#.#/###",
  "1": ".#./##./.#./.#./###",
  "2": "###/..#/###/#../###",
  "3": "###/..#/###/..#/###",
  "4": "#.#/#.#/###/..#/..#",
  "5": "###/#../###/..#/###",
  "6": "###/#../###/#.#/###",
  "7": "###/..#/..#/..#/..#",
  "8": "###/#.#/###/#.#/###",
  "9": "###/#.#/###/..#/###",
  " ": ".../.../.../.../...",
  "!": ".#./.#./.#./.../.#.",
  ":": ".../.#./.../.#./...",
  "-": ".../.../###/.../...",
  ".": ".../.../.../.../.#.",
  "/": "..#/..#/.#./#../#..",
  "<": "..#/.#./#../.#./..#",
  ">": "#../.#./..#/.#./#..",
  ",": ".../.../.../.#./#..",
  "+": ".../.#./###/.#./...",
};

/** The pixel rows of one character; unknown characters draw as a space. */
export const glyph = (c: string): readonly string[] =>
  (GLYPHS[c.toUpperCase()] ?? GLYPHS[" "]!).split("/");

export const GLYPH_WIDTH = 3;

/** Width in pixels of a line of text at a scale, with one pixel between characters. */
export const textWidth = (text: string, scale = 1): number =>
  text.length === 0 ? 0 : (text.length * (GLYPH_WIDTH + 1) - 1) * scale;
