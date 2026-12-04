export type CellMark = '' | 'filled' | 'cross';

export interface Nonogram {
  readonly rows: readonly (readonly number[])[];
  readonly columns: readonly (readonly number[])[];
}

export const PEN_SIZE = 5;
export const PIGPEN_PUZZLES: readonly Nonogram[] = [
  {
    rows: [[4], [1], [1], [1], [4]],
    columns: [[3], [1, 1], [1, 1], [1, 1], [1, 1]],
  },
  {
    rows: [[1, 1], [1, 1], [5], [1, 1], [1, 1]],
    columns: [[5], [1], [1], [1], [5]],
  },
  {
    rows: [[5], [1], [1], [1], [5]],
    columns: [[1, 1], [1, 1], [5], [1, 1], [1, 1]],
  },
  {
    rows: [[5], [1], [4], [1], [1]],
    columns: [[5], [1, 1], [1, 1], [1, 1], [1]],
  },
  {
    rows: [[5], [1], [3], [1], [1]],
    columns: [[5], [1, 1], [1, 1], [1], [1]],
  },
  {
    rows: [[3], [2, 2], [1, 1], [2, 2], [3]],
    columns: [[3], [2, 2], [1, 1], [2, 2], [3]],
  },
  {
    rows: [[1, 1], [2, 1], [1, 1, 1], [1, 2], [1, 1]],
    columns: [[5], [1], [1], [1], [5]],
  },
];

export function runLengths(filled: readonly boolean[]): number[] {
  const result: number[] = [];
  let run = 0;
  for (const cell of filled) {
    if (cell) run++;
    else if (run) {
      result.push(run);
      run = 0;
    }
  }
  if (run) result.push(run);
  return result;
}

export function matchesClues(marks: readonly CellMark[], puzzle: Nonogram): boolean {
  const filled = (row: number, column: number) => marks[row * PEN_SIZE + column] === 'filled';
  const lineMatches = (line: readonly boolean[], clues: readonly number[]) =>
    runLengths(line).join() === clues.join();
  return (
    puzzle.rows.every((clues, row) =>
      lineMatches(puzzle.columns.map((_, col) => filled(row, col)), clues),
    ) &&
    puzzle.columns.every((clues, col) =>
      lineMatches(puzzle.rows.map((_, row) => filled(row, col)), clues),
    )
  );
}


