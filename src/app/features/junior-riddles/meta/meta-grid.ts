import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
} from '@angular/core';
import { normalizeAnswer } from '../../riddles/game.model';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';

// Chaque chiffre indique le nombre de lettres de la case.
const LAYOUT = ['....1..', '....1..', '3111211', '1...1..', '1...1..', '21112..', '1...1..'];
const WIDTH = LAYOUT[0].length;
const TOP_CLUE_START = 4;
const STORAGE_PREFIX = 'jdl-junior-meta-v2:';
const LEGACY_STORAGE_PREFIX = 'jdl-junior-meta-v1:';
const CAPACITIES = Array.from(LAYOUT.join(''), (cell) => (cell === '.' ? 0 : Number(cell)));

type Direction = readonly [row: number, column: number];
const ACROSS: Direction = [0, 1];
const DOWN: Direction = [1, 0];
const ARROWS: Partial<Record<string, Direction>> = {
  ArrowUp: [-1, 0],
  ArrowDown: DOWN,
  ArrowLeft: [0, -1],
  ArrowRight: ACROSS,
};

function neighbor(index: number, rowOffset: number, columnOffset: number): number | undefined {
  const column = (index % WIDTH) + columnOffset;
  if (column < 0 || column >= WIDTH) return undefined;
  const next = index + rowOffset * WIDTH + columnOffset;
  return CAPACITIES[next] ? next : undefined;
}

const CLUES = [
  {
    start: TOP_CLUE_START,
    number: 1,
    direction: DOWN,
    text: 'Cartouches et autres projectiles utilisés pour tirer.',
    answer: 'MUNITIONS',
  },
  {
    start: 2 * WIDTH,
    number: 2,
    direction: ACROSS,
    text: 'Personne qui répare les chaussures.',
    answer: 'CORDONNIER',
  },
  {
    start: 2 * WIDTH,
    number: 2,
    direction: DOWN,
    text: 'Rebord horizontal qui dépasse en haut d’un mur.',
    answer: 'CORNICHE',
  },
  {
    start: 5 * WIDTH,
    number: 3,
    direction: ACROSS,
    text: 'Petit morceau de tissu pour faire la poussière.',
    answer: 'CHIFFON',
  },
].map((clue) => {
  const cells: number[] = [];
  for (
    let cell: number | undefined = clue.start;
    cell !== undefined;
    cell = neighbor(cell, ...clue.direction)
  ) {
    cells.push(cell);
  }
  const letterCount = cells.reduce((count, cell) => count + CAPACITIES[cell], 0);
  return { ...clue, cells, letterCount };
});

type MetaClue = (typeof CLUES)[number];
const CLUE_NUMBERS = new Map(CLUES.map((clue) => [clue.start, clue.number]));

const CROSSINGS = new Set(
  CAPACITIES.map((_, index) => index).filter(
    (index) => CLUES.filter((clue) => clue.cells.includes(index)).length === 2,
  ),
);

function cellLetters(value: unknown, capacity: number): string {
  if (typeof value !== 'string') return '';
  return normalizeAnswer(value).replace(/[0-9]/g, '').slice(0, capacity);
}

@Component({
  selector: 'app-junior-meta-grid',
  templateUrl: './meta-grid.html',
  styleUrl: './meta-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetaGrid {
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly game = inject(GameStore);
  private readonly participants = inject(ParticipantStore);
  protected readonly storageKey = computed(
    () =>
      `${STORAGE_PREFIX}${this.participants.participant()?.id ?? 'anonymous'}:${this.game.round()?.id ?? 'preview'}`,
  );
  private direction = DOWN;
  protected readonly width = WIDTH;
  protected readonly capacities = CAPACITIES;
  protected readonly clueNumbers = CLUE_NUMBERS;
  protected readonly crossings = CROSSINGS;
  protected readonly clueGroups = [
    { label: 'Horizontalement', clues: CLUES.filter((clue) => clue.direction === ACROSS) },
    { label: 'Verticalement', clues: CLUES.filter((clue) => clue.direction === DOWN) },
  ];
  protected readonly focused = linkedSignal({
    source: this.storageKey,
    computation: () => CAPACITIES.findIndex(Boolean),
  });
  protected readonly letters = linkedSignal({
    source: this.storageKey,
    computation: (key) => this.restore(key),
  });
  protected readonly hasLetters = computed(() => this.letters().some(Boolean));
  protected readonly valid = computed(() =>
    CLUES.every((clue) => clue.cells.map((cell) => this.letters()[cell]).join('') === clue.answer),
  );

  protected describeCell(index: number): string {
    const row = Math.floor(index / WIDTH) + 1;
    const column = (index % WIDTH) + 1;
    const number = this.clueNumbers.get(index);
    const clue = number ? `, départ ${number}` : '';
    const crossing = this.crossings.has(index) ? ', croisement' : '';
    return `Ligne ${row}, colonne ${column}${clue}${crossing}`;
  }

  protected chooseClue(clue: MetaClue): void {
    this.direction = clue.direction;
    this.focus(
      clue.cells.find((cell) => this.letters()[cell].length < CAPACITIES[cell]) ?? clue.start,
    );
  }

  protected clearGrid(): void {
    this.saveLetters(CAPACITIES.map(() => ''));
  }

  protected selectCell(input: HTMLInputElement, index: number): void {
    this.focused.set(index);
    if (this.step(index, 1) === undefined && this.step(index, -1) === undefined) {
      this.direction = this.direction === DOWN ? ACROSS : DOWN;
    }
    input.select();
  }

  protected editCell(event: Event, index: number, capacity: number): void {
    if ((event as InputEvent).isComposing) return;
    const input = event.target as HTMLInputElement;
    const value = cellLetters(input.value, capacity);
    input.value = value;
    if (value !== this.letters()[index]) {
      const letters = [...this.letters()];
      letters[index] = value;
      this.saveLetters(letters);
    }
    if (value.length === capacity) this.focus(this.step(index, 1));
  }

  protected moveFocus(event: KeyboardEvent, index: number): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      const next = neighbor(index, ...arrow);
      if (next === undefined) return;
      this.direction = arrow[0] ? DOWN : ACROSS;
      this.focus(next);
    } else if (event.key === 'Backspace' && !this.letters()[index]) {
      event.preventDefault();
      this.focus(this.step(index, -1));
    }
  }

  private step(index: number, distance: number): number | undefined {
    const [row, column] = this.direction;
    return neighbor(index, row * distance, column * distance);
  }

  private focus(index: number | undefined): void {
    if (index === undefined) return;
    this.host.nativeElement.querySelector<HTMLInputElement>(`#meta-cell-${index}`)?.focus();
  }

  private saveLetters(letters: string[]): void {
    this.letters.set(letters);
    try {
      this.browser?.localStorage.setItem(this.storageKey(), JSON.stringify(letters));
    } catch {
      // Le brouillon reste disponible en mémoire.
    }
  }

  private restore(key: string): string[] {
    try {
      const storage = this.browser?.localStorage;
      let saved: unknown = JSON.parse(storage?.getItem(key) ?? 'null');
      if (saved === null) {
        const legacyKey = LEGACY_STORAGE_PREFIX + key.slice(STORAGE_PREFIX.length);
        const legacy: unknown = JSON.parse(storage?.getItem(legacyKey) ?? 'null');
        if (Array.isArray(legacy) && legacy.length === CAPACITIES.length - WIDTH) {
          // L’ancienne première case contenait les deux lettres des nouvelles cases.
          const firstLetters = cellLetters(legacy[TOP_CLUE_START], 2);
          const shifted = [...Array<string>(WIDTH).fill(''), ...legacy];
          shifted[TOP_CLUE_START] = firstLetters.charAt(0);
          shifted[TOP_CLUE_START + WIDTH] = firstLetters.charAt(1);
          saved = shifted;
        }
      }
      if (Array.isArray(saved)) {
        return CAPACITIES.map((capacity, index) => cellLetters(saved[index], capacity));
      }
    } catch {
      // Un brouillon illisible peut être remplacé par une grille vide.
    }
    return CAPACITIES.map(() => '');
  }
}
