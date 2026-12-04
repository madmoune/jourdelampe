import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SEMAPHORE_SIGNALS } from '../../cheatsheet/cheatsheet';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';
import {
  flagCells,
  FLAG_DIGITS,
  isCompleteSudoku,
  SUDOKU_GIVENS,
} from './sudoku.model';
import { SudokuPlay } from './sudoku-play';

const SOLVED_SUDOKU = [
  1, 4, 2, 6, 9, 8, 7, 3, 5,
  5, 7, 3, 1, 4, 2, 9, 8, 6,
  6, 9, 8, 5, 7, 3, 4, 2, 1,
  8, 5, 7, 3, 1, 4, 6, 9, 2,
  2, 6, 9, 8, 5, 7, 1, 4, 3,
  3, 1, 4, 2, 6, 9, 5, 7, 8,
  9, 8, 5, 7, 3, 1, 2, 6, 4,
  7, 3, 1, 4, 2, 6, 8, 5, 9,
  4, 2, 6, 9, 8, 5, 3, 1, 7,
];

const left: Record<string, number> = {
  up: 1,
  high: 2,
  out: 5,
  low: 8,
  down: 7,
  'across-high': 0,
  'across-low': 6,
};
const right: Record<string, number> = {
  up: 1,
  high: 0,
  out: 3,
  low: 6,
  down: 7,
  'across-high': 2,
  'across-low': 8,
};

const poseKey = (positions: readonly number[]) => [...positions].sort((a, b) => a - b).join();

describe('sudoku enfant', () => {
  it('reste plus accessible et décode MUNITIONS', () => {
    expect(SUDOKU_GIVENS.filter(Boolean)).toHaveLength(45);
    expect(isCompleteSudoku(SOLVED_SUDOKU)).toBe(true);

    expect(
      FLAG_DIGITS.map((_, box) => {
        const cells = flagCells(SOLVED_SUDOKU, box);
        return SEMAPHORE_SIGNALS.find(
          (signal) => poseKey([left[signal.left], right[signal.right]]) === poseKey(cells),
        )?.letter;
      }).join(''),
    ).toBe('MUNITIONS');
  });
});

describe('interface du sudoku enfant', () => {
  const round = signal({ id: 'one' });

  beforeEach(() => {
    localStorage.removeItem('jdl-junior-sudoku-v1:alice:one');
    TestBed.configureTestingModule({
      imports: [SudokuPlay],
      providers: [
        { provide: GameStore, useValue: { round } },
        { provide: ParticipantStore, useValue: { participant: signal({ id: 'alice' }) } },
      ],
    });
  });

  afterEach(() => localStorage.removeItem('jdl-junior-sudoku-v1:alice:one'));

  it('affiche les règles et un seul alphabet de sémaphore illustré', () => {
    const fixture = TestBed.createComponent(SudokuPlay);
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;

    expect(page.querySelector('#sudoku-guide')).not.toBeNull();
    expect(page.querySelector('table[aria-describedby="sudoku-guide"]')).not.toBeNull();
    const guide = page.querySelector('.semaphore-guide')!;
    expect(guide.querySelector('h2')?.textContent).toBe('Alphabet sémaphore');
    expect(guide.querySelectorAll('app-semaphore-alphabet')).toHaveLength(1);
    expect(guide.querySelectorAll('.semaphore-pose')).toHaveLength(26);
    const letters = [...guide.querySelectorAll('.signal-letter')]
      .map((letter) => letter.textContent)
      .join('');
    expect(letters).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    expect(guide.querySelector('table')).toBeNull();
    expect(page.querySelectorAll('.signal-flags')).toHaveLength(9);
    expect(page.querySelectorAll('input[readonly]')).toHaveLength(45);
  });
});
