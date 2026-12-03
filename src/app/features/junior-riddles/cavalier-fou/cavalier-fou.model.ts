export const CAVALIER_ROWS = [
  'TBCOTOOT',
  'RRTOCUEN',
  'EETAOREN',
  'PTBIEOEP',
  'ILFTMUCT',
  'MGAIRIOC',
  'PPZUTVAS',
  'AOHEREOR',
] as const;

export const CAVALIER_SIZE = CAVALIER_ROWS.length;
export const CAVALIER_LETTERS = [...CAVALIER_ROWS.join('')];

export const CAVALIER_WORDS = [
  { text: 'LICORNE', color: '#a6cdef' },
  { text: 'MOUFETTE', color: '#b5dba5' },
  { text: 'PROUT', color: '#f1afb9' },
  { text: 'CROTTE', color: '#c5b1e7' },
  { text: 'MORVE', color: '#afddd5' },
  { text: 'PATATE', color: '#efc29f' },
  { text: 'PUTOIS', color: '#d2dc85' },
  { text: 'PIRATE', color: '#efa7d9' },
  { text: 'GAZ', color: '#a3b2de' },
  { text: 'BOBO', color: '#c8c6cc' },
] as const;

export type CavalierWord = (typeof CAVALIER_WORDS)[number];

export interface FoundCavalierPath {
  readonly word: CavalierWord;
  readonly cells: readonly number[];
}

const WORDS_BY_TEXT = new Map<string, CavalierWord>(
  CAVALIER_WORDS.map((word) => [word.text, word]),
);

export function isKnightJump(from: number, to: number, size: number = CAVALIER_SIZE): boolean {
  const rows = Math.abs(Math.floor(to / size) - Math.floor(from / size));
  const columns = Math.abs((to % size) - (from % size));
  return (rows === 2 && columns === 1) || (rows === 1 && columns === 2);
}

export function pathLetters(cells: readonly number[]): string {
  return cells.map((cell) => CAVALIER_LETTERS[cell]).join('');
}

export function findCavalierWord(cells: readonly number[]): CavalierWord | undefined {
  return WORDS_BY_TEXT.get(pathLetters(cells));
}

/** Restaure les parcours trouvés sans faire confiance aux valeurs stockées. */
export function readFoundPaths(value: unknown): readonly FoundCavalierPath[] {
  if (!Array.isArray(value)) return [];
  const found = new Set<CavalierWord>();
  const occupied = new Set<number>();
  const paths: FoundCavalierPath[] = [];
  for (const cells of value) {
    if (
      !Array.isArray(cells) ||
      !cells.every(
        (cell, index) =>
          typeof cell === 'number' &&
          Number.isInteger(cell) &&
          cell >= 0 &&
          cell < CAVALIER_LETTERS.length &&
          !occupied.has(cell) &&
          (index === 0 || isKnightJump(cells[index - 1], cell)),
      ) ||
      new Set(cells).size !== cells.length
    ) {
      continue;
    }
    const word = findCavalierWord(cells);
    if (!word || found.has(word)) continue;
    found.add(word);
    cells.forEach((cell) => occupied.add(cell));
    paths.push({ word, cells });
  }
  return paths;
}
