import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
} from '@angular/core';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';
import {
  CAVALIER_LETTERS,
  CAVALIER_ROWS,
  CAVALIER_SIZE,
  CAVALIER_WORDS,
  CavalierWord,
  findCavalierWord,
  FoundCavalierPath,
  isKnightJump,
  pathLetters,
  readFoundPaths,
} from './cavalier-fou.model';

const BOARD_ARROWS: Partial<Record<string, readonly [number, number]>> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

@Component({
  selector: 'app-junior-cavalier-fou-play',
  templateUrl: './cavalier-fou-play.html',
  styleUrl: './cavalier-fou-play.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CavalierFouPlay {
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly game = inject(GameStore);
  private readonly participants = inject(ParticipantStore);
  private readonly storageKey = computed(
    () =>
      `jdl-cavalier-fou-v1:${this.participants.participant()?.id ?? 'anonymous'}:${this.game.round()?.id ?? 'preview'}`,
  );
  protected readonly rows = CAVALIER_ROWS.map((row) => [...row]);
  protected readonly size = CAVALIER_SIZE;
  protected readonly words = CAVALIER_WORDS;
  protected readonly example = Array.from({ length: 25 }, (_, index) => ({
    knight: index === 12,
    landing: isKnightJump(12, index, 5),
  }));
  protected readonly foundPaths = linkedSignal({
    source: this.storageKey,
    computation: (key): readonly FoundCavalierPath[] => this.restore(key),
  });
  protected readonly path = linkedSignal({
    source: this.storageKey,
    computation: (): readonly number[] => [],
  });
  protected readonly focused = linkedSignal({
    source: this.storageKey,
    computation: () => 0,
  });
  protected readonly feedback = linkedSignal({
    source: this.storageKey,
    computation: () => '',
  });
  protected readonly highlightedWord = linkedSignal({
    source: this.storageKey,
    computation: () => '',
  });
  protected readonly pathText = computed(() => pathLetters(this.path()));
  protected readonly foundWords = computed(
    () => new Set(this.foundPaths().map(({ word }) => word)),
  );
  protected readonly occupied = computed(() => {
    const occupied = new Map<number, CavalierWord>();
    for (const { word, cells } of this.foundPaths()) {
      for (const cell of cells) occupied.set(cell, word);
    }
    return occupied;
  });
  protected readonly complete = computed(() => this.foundPaths().length === this.words.length);
  protected readonly destinations = computed(() => {
    const path = this.path();
    const last = path.at(-1);
    const occupied = this.occupied();
    const hops = new Set<number>();
    if (last !== undefined) {
      CAVALIER_LETTERS.forEach((_, index) => {
        if (!occupied.has(index) && !path.includes(index) && isKnightJump(last, index)) {
          hops.add(index);
        }
      });
    }
    return hops;
  });

  protected playCell(index: number): void {
    if (this.complete() || this.occupied().has(index)) return;
    const path = this.path();
    const last = path.at(-1);
    if (last === index) {
      this.undo();
      return;
    }
    if (path.includes(index)) {
      this.feedback.set('Cette case fait déjà partie de ton tracé.');
      return;
    }
    if (last !== undefined && !isKnightJump(last, index)) {
      this.feedback.set('Le cavalier saute en L. Essaie une des cases avec un point.');
      return;
    }

    const next = [...path, index];
    const word = findCavalierWord(next);
    if (word && !this.foundWords().has(word)) {
      this.save([...this.foundPaths(), { word, cells: next }]);
      this.path.set([]);
      this.highlightedWord.set('');
      this.feedback.set(`${word.text} trouvé!`);
      return;
    }

    this.path.set(next);
    const letters = this.pathText();
    const matchesStart = this.words.some(
      (candidate) => !this.foundWords().has(candidate) && candidate.text.startsWith(letters),
    );
    this.feedback.set(matchesStart ? '' : 'Ce tracé ne commence aucun des mots à trouver.');
  }

  protected undo(): void {
    this.path.update((path) => path.slice(0, -1));
    this.feedback.set('');
  }

  protected clearPath(): void {
    this.path.set([]);
    this.feedback.set('');
  }

  protected restart(): void {
    this.clearPath();
    this.highlightedWord.set('');
    this.save([]);
  }

  protected cellLabel(index: number, letter: string): string {
    const row = Math.floor(index / this.size) + 1;
    const column = (index % this.size) + 1;
    const word = this.occupied().get(index);
    const details = word ? `, mot trouvé ${word.text}` : this.complete() ? ', lettre restante' : '';
    const landing = this.destinations().has(index) ? ', saut possible' : '';
    return `${letter}, ligne ${row}, colonne ${column}${details}${landing}`;
  }

  protected moveFocus(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Backspace') {
      event.preventDefault();
      this.undo();
      return;
    }
    if (event.key === 'Escape') {
      this.clearPath();
      return;
    }
    const move = BOARD_ARROWS[event.key];
    if (!move) return;
    event.preventDefault();
    const row = Math.floor(index / this.size) + move[0];
    const column = (index % this.size) + move[1];
    if (row >= 0 && row < this.size && column >= 0 && column < this.size) {
      this.host.nativeElement
        .querySelector<HTMLButtonElement>(`[data-cell="${row * this.size + column}"]`)
        ?.focus();
    }
  }

  private save(paths: readonly FoundCavalierPath[]): void {
    this.foundPaths.set(paths);
    try {
      this.browser?.localStorage.setItem(
        this.storageKey(),
        JSON.stringify(paths.map(({ cells }) => cells)),
      );
    } catch {
      // Les mots trouvés restent disponibles dans la page.
    }
  }

  private restore(key: string): readonly FoundCavalierPath[] {
    try {
      return readFoundPaths(JSON.parse(this.browser?.localStorage.getItem(key) ?? 'null'));
    } catch {
      return [];
    }
  }
}
