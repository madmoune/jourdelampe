import { computed, inject, Injectable } from '@angular/core';
import { GameStore } from './game-store';
import { ParticipantStore } from './participant-store';
import { isAdultRegularRiddle, JUNIOR_META_ID, META_ID, RIDDLE_COUNT } from './riddle-pages';
import { META_PREVIEW_UNLOCKED, RIDDLE_PREVIEW } from './riddle-release';
import { JUNIOR_RIDDLE_IDS } from '../junior-riddles/junior-riddle-pages';

/** Accès au méta et aux informations débloquées, sans attribuer les réussites des autres. */
@Injectable({ providedIn: 'root' })
export class PlayerProgress {
  readonly game = inject(GameStore);
  private readonly participants = inject(ParticipantStore);
  private readonly entries = computed(() => {
    const participantId = this.participants.participant()?.id;
    const team = this.game.mode() === 'team';
    return this.game.riddles().map((riddle) => {
      const personalSolutions = riddle.solutions.filter(
        (solution) => solution.participantId === participantId,
      );
      const solutions = team ? riddle.solutions : personalSolutions;
      return {
        ...riddle,
        solutions,
        solvedByMe: personalSolutions.length > 0,
        infoUnlocked: this.game.ready() && solutions.length > 0,
      };
    });
  });
  readonly riddles = computed(() =>
    this.entries().filter((riddle) => isAdultRegularRiddle(riddle.id)),
  );
  readonly meta = computed(() => this.riddle(META_ID));
  readonly finaleContext = computed(() => {
    const round = this.game.round();
    if (!round || !this.game.ready()) return null;
    if (this.game.mode() === 'team') return `${round.id}:team`;
    const id = this.participants.participant()?.id;
    return id && this.participants.canSolve() ? `${round.id}:individual:${id}` : null;
  });
  readonly finaleUnlocked = computed(() => !!this.finaleContext() && !!this.meta()?.infoUnlocked);
  readonly juniorMeta = computed(() => this.riddle(JUNIOR_META_ID));
  readonly juniorMetaUnlocked = computed(
    () => this.game.ready() && JUNIOR_RIDDLE_IDS.every((id) => this.riddle(id)?.infoUnlocked),
  );
  readonly solvedCount = computed(
    () => this.riddles().filter((riddle) => riddle.solutions.length > 0).length,
  );
  readonly metaUnlocked = computed(
    () =>
      this.game.ready() &&
      this.riddles().length >= RIDDLE_COUNT &&
      this.solvedCount() === this.riddles().length,
  );

  riddle(id: string) {
    return this.entries().find((riddle) => riddle.id === id);
  }
}

export function injectMetaUnlocked() {
  const previewUnlocked = inject(RIDDLE_PREVIEW) && inject(META_PREVIEW_UNLOCKED);
  const progress = inject(PlayerProgress);
  return computed(() => previewUnlocked || progress.metaUnlocked());
}

export function injectJuniorMetaUnlocked() {
  const preview = inject(RIDDLE_PREVIEW);
  const progress = inject(PlayerProgress);
  return computed(() => preview || progress.juniorMetaUnlocked());
}
