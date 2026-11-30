// Pixel art for Buggy Racer 2027, all drawn for this game. Each sprite is rows of palette letters;
// '.' is transparent. The font is a 3x5 pixel alphabet.

export const PALETTE: Record<string, string> = {
  K: '#101018',
  D: '#34343c',
  G: '#80808c',
  g: '#b4b4be',
  W: '#f8f8f8',
  Y: '#f8d028',
  O: '#e8701c',
  R: '#d82828',
  L: '#ff5050',
  B: '#2858d8',
  N: '#6c4020',
  n: '#a46430',
  E: '#1e7a2a',
  e: '#48b83c',
  S: '#d8a860',
  s: '#b07c3c',
};

/** The player's buggy from behind: roll cage, red helmet, fat rear tyres. */
export const BUGGY = [
  '..........KKKKKKKKKKKK..........',
  '..........K....RRRR..K..........',
  '..........K...RRWWRR.K..........',
  '..........K...RRRRRR.K..........',
  '...YYYYYYYYYYYYYYYYYYYYYYYYYY...',
  '..YOOOOOOOOOOOOOOOOOOOOOOOOOOY..',
  'KKKKKKYYYYYYYYYYYYYYYYYYYYKKKKKK',
  'KDDDDKYLLYYYYYYYYYYYYYYLLYKDDDDK',
  'KDGGDKYLLYYYYGGGGGGYYYYLLYKDGGDK',
  'KDDDDKOOOOOOOGKKKKGOOOOOOOKDDDDK',
  'KDGGDK.......GKKKKG.......KDGGDK',
  'KDDDDK.........KK.........KDDDDK',
  'KDGGDK....................KDGGDK',
  'KDDDDK....................KDDDDK',
  '.KKKK......................KKKK.',
];

/** A pennant on a pole; 'C' is replaced by the flag's colour. */
export const FLAG = [
  'GCCCCCC.',
  'GCCCCCCC',
  'GCCCCCCC',
  'GCCCCCC.',
  'GCCCC...',
  'G.......',
  'G.......',
  'G.......',
  'G.......',
  'G.......',
  'G.......',
  'G.......',
  'G.......',
  'G.......',
  'G.......',
  'K.......',
];

export const FLAG_COLOURS = ['#d82828', '#f8d028', '#2858d8', '#f8f8f8', '#48b83c'] as const;

export const ROCK = [
  '...GGGG.....',
  '.GGgGGGGG...',
  'GGgGGGGGGGG.',
  'GGGGGGGGGDGG',
  'GGGGGGGGDDGG',
  '.DGGGGGDDDD.',
  '..DDDDDDDD..',
];

export const CACTUS = [
  '....EE......',
  '...EeeE.....',
  '...EeeE.....',
  '...EeeE..E..',
  'E..EeeE.EeE.',
  'EeEEeeE.EeE.',
  'EeEEeeEEEeE.',
  'EeEEeeEEEE..',
  '.EEEeeE.....',
  '...EeeE.....',
  '...EeeE.....',
  '...EeeE.....',
  '...EeeE.....',
  '...EeeE.....',
  '..sSSSSs....',
];

export const SIGN = [
  '.......KK.......',
  '......KYYK......',
  '.....KYYYYK.....',
  '....KYYKKYYK....',
  '...KYYYKKYYYK...',
  '..KYYYYKKYYYYK..',
  '.KYYYYYKKYYYYYK.',
  'KYYYYYYYYYYYYYYK',
  '.KYYYYYKKYYYYYK.',
  '..KYYYYYYYYYYK..',
  '...KYYYYYYYYK...',
  '....KYYYYYYK....',
  '.....KYYYYK.....',
  '......KYYK......',
  '.......KK.......',
  '.......GG.......',
  '.......GG.......',
  '.......GG.......',
  '.......DD.......',
];

const GLYPHS: Record<string, string> = {
  A: '###/#.#/###/#.#/#.#',
  B: '##./#.#/##./#.#/##.',
  C: '###/#../#../#../###',
  D: '##./#.#/#.#/#.#/##.',
  E: '###/#../##./#../###',
  F: '###/#../##./#../#..',
  G: '###/#../#.#/#.#/###',
  H: '#.#/#.#/###/#.#/#.#',
  I: '###/.#./.#./.#./###',
  J: '..#/..#/..#/#.#/###',
  K: '#.#/#.#/##./#.#/#.#',
  L: '#../#../#../#../###',
  M: '#.#/###/###/#.#/#.#',
  N: '##./#.#/#.#/#.#/#.#',
  O: '###/#.#/#.#/#.#/###',
  P: '###/#.#/###/#../#..',
  Q: '###/#.#/#.#/###/..#',
  R: '##./#.#/##./#.#/#.#',
  S: '###/#../###/..#/###',
  T: '###/.#./.#./.#./.#.',
  U: '#.#/#.#/#.#/#.#/###',
  V: '#.#/#.#/#.#/#.#/.#.',
  W: '#.#/#.#/###/###/#.#',
  X: '#.#/#.#/.#./#.#/#.#',
  Y: '#.#/#.#/.#./.#./.#.',
  Z: '###/..#/.#./#../###',
  '0': '###/#.#/#.#/#.#/###',
  '1': '.#./##./.#./.#./###',
  '2': '###/..#/###/#../###',
  '3': '###/..#/###/..#/###',
  '4': '#.#/#.#/###/..#/..#',
  '5': '###/#../###/..#/###',
  '6': '###/#../###/#.#/###',
  '7': '###/..#/..#/..#/..#',
  '8': '###/#.#/###/#.#/###',
  '9': '###/#.#/###/..#/###',
  ' ': '.../.../.../.../...',
  '!': '.#./.#./.#./.../.#.',
  ':': '.../.#./.../.#./...',
  '-': '.../.../###/.../...',
  '.': '.../.../.../.../.#.',
  '/': '..#/..#/.#./#../#..',
};

/** The pixel rows of one character; unknown characters draw as a space. */
export const glyph = (c: string): readonly string[] =>
  (GLYPHS[c.toUpperCase()] ?? GLYPHS[' ']).split('/');

export const GLYPH_WIDTH = 3;
export const GLYPH_HEIGHT = 5;

/** Width in pixels of a line of text at a scale, with one pixel between characters. */
export const textWidth = (text: string, scale = 1): number =>
  text.length === 0 ? 0 : (text.length * (GLYPH_WIDTH + 1) - 1) * scale;
