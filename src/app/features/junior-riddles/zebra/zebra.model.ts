export const ZEBRA_CATEGORIES = {
  name: { label: 'Nom', values: ['Nina', 'Milo', 'Zoé', 'Léo'] },
  food: { label: 'Nourriture', values: ['Tacos', 'Crêpes', 'Macaroni', 'Poutine'] },
  dish: { label: 'Vaisselle', values: ['Bol', 'Passoire', 'Seau de plage', 'Assiette'] },
  drink: {
    label: 'Breuvage',
    values: ['Lait au chocolat', 'Eau pétillante', 'Limonade', 'Jus de pomme'],
  },
} as const;

export type CategoryId = keyof typeof ZEBRA_CATEGORIES;

type Item = {
  [Category in CategoryId]: readonly [
    category: Category,
    value: (typeof ZEBRA_CATEGORIES)[Category]['values'][number],
  ];
}[CategoryId];

interface ZebraClue {
  readonly text: string;
  readonly first: Item;
  readonly second: Item;
  readonly matches: boolean;
}

export const ZEBRA_CLUES: readonly ZebraClue[] = [
  {
    text: 'Milo a mangé dans la passoire.',
    first: ['name', 'Milo'],
    second: ['dish', 'Passoire'],
    matches: true,
  },
  {
    text: 'La poutine a été servie dans la passoire.',
    first: ['food', 'Poutine'],
    second: ['dish', 'Passoire'],
    matches: true,
  },
  {
    text: 'Zoé a mangé des tacos.',
    first: ['name', 'Zoé'],
    second: ['food', 'Tacos'],
    matches: true,
  },
  {
    text: 'Le macaroni a été servi dans le seau de plage.',
    first: ['food', 'Macaroni'],
    second: ['dish', 'Seau de plage'],
    matches: true,
  },
  {
    text: 'Nina n’a pas mangé de crêpes.',
    first: ['name', 'Nina'],
    second: ['food', 'Crêpes'],
    matches: false,
  },
  {
    text: 'Léo n’a pas mangé dans l’assiette.',
    first: ['name', 'Léo'],
    second: ['dish', 'Assiette'],
    matches: false,
  },
  {
    text: 'La personne qui a mangé les tacos a bu de la limonade.',
    first: ['food', 'Tacos'],
    second: ['drink', 'Limonade'],
    matches: true,
  },
  {
    text: 'La personne qui a mangé dans le seau de plage a bu du jus de pomme.',
    first: ['dish', 'Seau de plage'],
    second: ['drink', 'Jus de pomme'],
    matches: true,
  },
  {
    text: 'Milo n’a pas bu de lait au chocolat.',
    first: ['name', 'Milo'],
    second: ['drink', 'Lait au chocolat'],
    matches: false,
  },
];

export interface ZebraBlock {
  readonly row: CategoryId;
  readonly column: CategoryId;
  readonly letters: readonly [string, string, string, string];
}

// L’ordre des blocs et de leurs lignes détermine la lecture des lettres cochées.
export const ZEBRA_BLOCKS: readonly ZebraBlock[] = [
  { row: 'name', column: 'food', letters: ['GNLP', 'MPTE', 'MFVH', 'AODF'] },
  { row: 'name', column: 'dish', letters: ['AVTI', 'NSDM', 'UNGE', 'CPLD'] },
  { row: 'name', column: 'drink', letters: ['SPFR', 'HEUG', 'GETO', 'ELVS'] },
  { row: 'drink', column: 'food', letters: ['LSRG', 'VPHT', 'CAPD', 'ECOL'] },
  { row: 'drink', column: 'dish', letters: ['RFGE', 'SDAG', 'ENIO', 'VMNC'] },
  { row: 'dish', column: 'food', letters: ['ANHS', 'MUNI', 'CIEO', 'REAT'] },
];

export type ZebraMarks = Readonly<Record<string, 'yes' | 'no'>>;
export type ZebraCell = 'yes' | 'no' | 'blocked' | 'empty';

export function cellKey(block: ZebraBlock, row: number, column: number): string {
  return `${block.row}:${block.column}:${row}:${column}`;
}

export function cellState(
  marks: ZebraMarks,
  block: ZebraBlock,
  row: number,
  column: number,
): ZebraCell {
  const mark = marks[cellKey(block, row, column)];
  if (mark === 'yes') return mark;
  const rowTaken = ZEBRA_CATEGORIES[block.column].values.some(
    (_, other) => marks[cellKey(block, row, other)] === 'yes',
  );
  const columnTaken = ZEBRA_CATEGORIES[block.row].values.some(
    (_, other) => marks[cellKey(block, other, column)] === 'yes',
  );
  if (rowTaken || columnTaken) return 'blocked';
  return mark ?? 'empty';
}

export function cycleCell(
  marks: ZebraMarks,
  block: ZebraBlock,
  row: number,
  column: number,
): ZebraMarks {
  const state = cellState(marks, block, row, column);
  if (state === 'blocked') return marks;
  const key = cellKey(block, row, column);
  const next = { ...marks };
  if (state === 'no') delete next[key];
  else next[key] = state === 'empty' ? 'yes' : 'no';
  return next;
}

export function parseMarks(value: unknown): ZebraMarks {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const saved = value as Record<string, unknown>;
  const marks: Record<string, 'yes' | 'no'> = {};
  for (const block of ZEBRA_BLOCKS) {
    ZEBRA_CATEGORIES[block.row].values.forEach((_, row) => {
      ZEBRA_CATEGORIES[block.column].values.forEach((_, column) => {
        const key = cellKey(block, row, column);
        const mark = saved[key];
        if (mark === 'no' || (mark === 'yes' && cellState(marks, block, row, column) === 'empty')) {
          marks[key] = mark;
        }
      });
    });
  }
  return marks;
}

export function gridVerdict(marks: ZebraMarks): 'incomplete' | 'incorrect' | 'correct' {
  // Les trois blocs Nom identifient le propriétaire de chaque plat, vaisselle et breuvage.
  const diners: Record<CategoryId, number[]> = {
    name: ZEBRA_CATEGORIES.name.values.map((_, index) => index),
    food: [],
    dish: [],
    drink: [],
  };
  let consistent = true;
  for (const block of ZEBRA_BLOCKS) {
    for (const [row] of ZEBRA_CATEGORIES[block.row].values.entries()) {
      const column = ZEBRA_CATEGORIES[block.column].values.findIndex(
        (_, index) => marks[cellKey(block, row, index)] === 'yes',
      );
      if (column < 0) return 'incomplete';
      if (block.row === 'name') {
        diners[block.column][column] = row;
      } else if (diners[block.row][row] !== diners[block.column][column]) {
        consistent = false;
      }
    }
  }

  const dinerOf = ([category, value]: Item) =>
    diners[category][ZEBRA_CATEGORIES[category].values.findIndex((item) => item === value)];
  const respectsClues = ZEBRA_CLUES.every(
    ({ first, second, matches }) => (dinerOf(first) === dinerOf(second)) === matches,
  );
  return consistent && respectsClues ? 'correct' : 'incorrect';
}
