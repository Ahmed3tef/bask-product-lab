/**
 * Uncontracted (Grade 1) braille for the carton's embossed product name,
 * as on real pharmaceutical cartons. Pure data: no three.js.
 *
 * Dots are numbered 1-2-3 down the left column and 4-5-6 down the right.
 */

const LETTERS: Record<string, number[]> = {
  a: [1], b: [1, 2], c: [1, 4], d: [1, 4, 5], e: [1, 5],
  f: [1, 2, 4], g: [1, 2, 4, 5], h: [1, 2, 5], i: [2, 4], j: [2, 4, 5],
  k: [1, 3], l: [1, 2, 3], m: [1, 3, 4], n: [1, 3, 4, 5], o: [1, 3, 5],
  p: [1, 2, 3, 4], q: [1, 2, 3, 4, 5], r: [1, 2, 3, 5], s: [2, 3, 4], t: [2, 3, 4, 5],
  u: [1, 3, 6], v: [1, 2, 3, 6], w: [2, 4, 5, 6], x: [1, 3, 4, 6], y: [1, 3, 4, 5, 6], z: [1, 3, 5, 6],
};
const DIGITS = "1234567890";
const NUMBER_SIGN = [3, 4, 5, 6];
const HYPHEN = [3, 6];

export type BrailleCell = number[];

/** Encodes one word into cells (letters, digits with a number sign, hyphens). */
function encodeWord(word: string): BrailleCell[] {
  const cells: BrailleCell[] = [];
  let inNumber = false;
  for (const char of word.toLowerCase()) {
    const digit = DIGITS.indexOf(char);
    if (digit >= 0) {
      if (!inNumber) cells.push(NUMBER_SIGN);
      inNumber = true;
      cells.push(LETTERS["abcdefghij"[digit]]);
      continue;
    }
    inNumber = false;
    if (LETTERS[char]) cells.push(LETTERS[char]);
    else if (char === "-") cells.push(HYPHEN);
  }
  return cells;
}

/** Wraps text into lines of at most `maxCells`, breaking between words; extra lines are dropped. */
export function brailleLines(text: string, maxCells: number, maxLines: number): BrailleCell[][] {
  const lines: BrailleCell[][] = [];
  let line: BrailleCell[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const cells = encodeWord(word).slice(0, maxCells);
    if (cells.length === 0) continue;
    const needed = line.length === 0 ? cells.length : line.length + 1 + cells.length;
    if (needed > maxCells && line.length > 0) {
      lines.push(line);
      line = [];
    }
    line = line.length === 0 ? cells : [...line, [], ...cells];
  }
  if (line.length) lines.push(line);
  return lines.slice(0, maxLines);
}

/** Dot offsets within a cell, in dot pitches: column (0 | 1), row (0 | 1 | 2). */
export function dotOffset(dot: number): [column: number, row: number] {
  return dot <= 3 ? [0, dot - 1] : [1, dot - 4];
}
