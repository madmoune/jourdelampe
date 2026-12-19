import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameTimePipe } from './game-time.pipe';
import { GameStore, MANUAL_SOLVER_ID } from './game-store';
import type { RiddleSolution } from './game.model';
import { isAdultRegularRiddle, META_ID, RIDDLE_LIST_PATH, RIDDLE_PAGES } from './riddle-pages';
import { RIDDLE_PREVIEW, RIDDLE_PREVIEW_PATH } from './riddle-release';

interface TeamProgressEntry {
  readonly id: string;
  readonly title: string;
  readonly configured: boolean;
  readonly meta: boolean;
  readonly solutions: readonly RiddleSolution[];
}

@Component({
  selector: 'app-team-progress',
  imports: [RouterLink, GameTimePipe],
  templateUrl: './team-progress.html',
  styleUrl: './team-progress.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamProgress {
  protected readonly game = inject(GameStore);
  private readonly preview = inject(RIDDLE_PREVIEW);
  protected readonly homePath = (this.preview ? RIDDLE_PREVIEW_PATH : '') + RIDDLE_LIST_PATH;
  protected readonly entries = computed<readonly TeamProgressEntry[]>(() => {
    const liveById = new Map(this.game.riddles().map((riddle) => [riddle.id, riddle]));
    const knownIds = new Set<string>();
    const entries: TeamProgressEntry[] = [];

    for (const [id, page] of Object.entries(RIDDLE_PAGES)) {
      const live = liveById.get(id);
      knownIds.add(id);
      entries.push({
        id,
        title: live?.title || page.title,
        configured: !!live,
        meta: id === META_ID,
        solutions: live?.solutions ?? [],
      });
    }

    for (const riddle of this.game.riddles()) {
      if (!knownIds.has(riddle.id) && isAdultRegularRiddle(riddle.id)) {
        entries.push({
          id: riddle.id,
          title: riddle.title,
          configured: true,
          meta: false,
          solutions: riddle.solutions,
        });
      }
    }

    return entries;
  });
  protected readonly regularEntries = computed(() => this.entries().filter((entry) => !entry.meta));
  protected readonly solvedCount = computed(
    () => this.regularEntries().filter((entry) => entry.solutions.length > 0).length,
  );

  protected isLocked(entry: TeamProgressEntry): boolean {
    return entry.meta && !this.game.teamMetaUnlocked();
  }

  protected isSolved(entry: TeamProgressEntry): boolean {
    return entry.solutions.length > 0 && !this.isLocked(entry);
  }

  protected status(entry: TeamProgressEntry): string {
    if (!entry.configured) return 'À venir';
    if (this.isLocked(entry)) return 'Verrouillé';
    if (this.isSolved(entry)) return 'Résolue';
    return entry.meta ? 'Déverrouillé · non résolu' : 'Non résolue';
  }

  protected solverName(solution: RiddleSolution): string {
    return solution.participantId === MANUAL_SOLVER_ID
      ? 'Gestion (validation manuelle)'
      : solution.participantName;
  }
}
