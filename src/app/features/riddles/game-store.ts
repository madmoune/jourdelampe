import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { combineLatest } from 'rxjs';
import { RealtimeDatabase } from '../../core/services/realtime-database';
import {
  GameRound,
  GameMode,
  GameRiddle,
  parseGameSettings,
  GameSolutions,
  RiddleSolution,
  parseCatalog,
  parseRound,
  parseSolutions,
} from './game.model';
import { isAdultRegularRiddle, RIDDLE_COUNT } from './riddle-pages';

export const MANUAL_SOLVER_ID = '__manual__';
const MANUAL_SOLVER_NAME = 'Gestion';

@Injectable({ providedIn: 'root' })
export class GameStore {
  private readonly database = inject(RealtimeDatabase);
  private readonly catalogState = signal<readonly GameRiddle[]>([]);
  private readonly roundState = signal<GameRound | null>(null);
  private readonly solutionsState = signal<GameSolutions>({});
  private readonly modeState = signal<GameMode>('team');
  private readonly manualUnlockState = signal(false);
  private readonly readyState = signal(false);
  private readonly errorState = signal('');
  readonly catalog = this.catalogState.asReadonly();
  readonly round = this.roundState.asReadonly();
  readonly mode = this.modeState.asReadonly();
  readonly manualUnlock = this.manualUnlockState.asReadonly();
  readonly ready = this.readyState.asReadonly();
  readonly error = this.errorState.asReadonly();
  private readonly liveSolutions = computed<ReadonlyMap<string, readonly RiddleSolution[]>>(() => {
    const round = this.round();
    const solutions = this.solutionsState();
    return new Map(
      this.catalog().map((riddle) => [
        riddle.id,
        Object.values(solutions[riddle.id] ?? {})
          .filter((solution) => solution.roundId === round?.id)
          .sort(
            (a, b) => a.solvedAt - b.solvedAt || a.participantId.localeCompare(b.participantId),
          ),
      ]),
    );
  });
  readonly currentSolutionsFor = (riddleId: string): readonly RiddleSolution[] =>
    this.liveSolutions().get(riddleId) ?? [];
  readonly riddles = computed(() => {
    const round = this.round();
    const solutions = this.liveSolutions();
    return this.catalog().map((riddle) => {
      const liveSolutions = solutions.get(riddle.id) ?? [];
      const currentSolutions =
        riddle.manualResolved === false
          ? []
          : riddle.manualResolved === true && !liveSolutions.length && round
            ? [
                {
                  participantId: MANUAL_SOLVER_ID,
                  participantName: MANUAL_SOLVER_NAME,
                  riddleId: riddle.id,
                  riddleTitle: riddle.title,
                  roundId: round.id,
                  solvedAt: round.resetAt,
                },
              ]
            : liveSolutions;
      return { ...riddle, solutions: currentSolutions };
    });
  });
  private readonly regularRiddles = computed(() =>
    this.riddles().filter((riddle) => isAdultRegularRiddle(riddle.id)),
  );
  readonly riddleCount = computed(() => this.regularRiddles().length);
  readonly solvedCount = computed(
    () => this.regularRiddles().filter((riddle) => riddle.solutions.length > 0).length,
  );
  readonly teamMetaUnlocked = computed(
    () =>
      this.ready() &&
      this.riddleCount() >= RIDDLE_COUNT &&
      this.solvedCount() === this.riddleCount(),
  );
  readonly individualMetaCount = computed(() => {
    const riddles = this.regularRiddles();
    if (!this.ready() || riddles.length < RIDDLE_COUNT) return 0;
    return riddles[0].solutions
      .filter((solution) => solution.participantId !== MANUAL_SOLVER_ID)
      .filter((solution) =>
        riddles.every((riddle) =>
          riddle.solutions.some((entry) => entry.participantId === solution.participantId),
        ),
      ).length;
  });

  constructor() {
    combineLatest([
      this.database.watch<unknown>('game/catalog'),
      this.database.watch<unknown>('game/round'),
      this.database.watch<unknown>('game/solves'),
      this.database.watch<unknown>('game/settings'),
    ])
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: ([catalog, round, solutions, settings]) => {
          try {
            const parsedCatalog = parseCatalog(catalog);
            const parsedRound = parseRound(round);
            const parsedSolutions = parseSolutions(solutions);
            const parsedSettings = parseGameSettings(settings);
            this.catalogState.set(parsedCatalog);
            this.roundState.set(parsedRound);
            this.solutionsState.set(parsedSolutions);
            this.modeState.set(parsedSettings.mode);
            this.manualUnlockState.set(parsedSettings.manualUnlock);
            this.readyState.set(true);
            this.errorState.set('');
          } catch {
            this.unavailable();
          }
        },
        error: () => this.unavailable(),
      });
  }

  private unavailable(): void {
    this.readyState.set(false);
    this.errorState.set('L’état du jeu est indisponible. Recharge la page pour réessayer.');
  }
}
