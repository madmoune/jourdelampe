import {
  JUNIOR_CAVALIER_FOU_ID,
  JUNIOR_META_ID,
  JUNIOR_PIGPEN_ID,
  JUNIOR_SUDOKU_ID,
  JUNIOR_ZEBRA_ID,
} from '../riddles/riddle-pages';

export const JUNIOR_RIDDLE_LIST_PATH = '/enigmes-juniors';
export const JUNIOR_RIDDLE_IDS = [
  JUNIOR_ZEBRA_ID,
  JUNIOR_CAVALIER_FOU_ID,
  JUNIOR_PIGPEN_ID,
  JUNIOR_SUDOKU_ID,
] as const;

export const JUNIOR_RIDDLE_PAGES = {
  [JUNIOR_CAVALIER_FOU_ID]: {
    path: `${JUNIOR_RIDDLE_LIST_PATH}/le-cavalier-fou`,
    title: 'Le cavalier fou',
  },
  [JUNIOR_PIGPEN_ID]: {
    path: `${JUNIOR_RIDDLE_LIST_PATH}/la-porcherie`,
    title: 'C’est nono',
  },
  [JUNIOR_SUDOKU_ID]: { path: `${JUNIOR_RIDDLE_LIST_PATH}/sudoquoi`, title: 'Sudoquoi?' },
  [JUNIOR_ZEBRA_ID]: {
    path: `${JUNIOR_RIDDLE_LIST_PATH}/zebra-en-sauce`,
    title: 'Zebra en sauce',
  },
  [JUNIOR_META_ID]: {
    path: `${JUNIOR_RIDDLE_LIST_PATH}/hommage-a-mon-pere`,
    title: 'Hommage à mon père (méta)',
  },
} as const;

export function juniorRiddlePage(
  id: string,
): { readonly path: string; readonly title: string } | undefined {
  return Object.hasOwn(JUNIOR_RIDDLE_PAGES, id)
    ? JUNIOR_RIDDLE_PAGES[id as keyof typeof JUNIOR_RIDDLE_PAGES]
    : undefined;
}
