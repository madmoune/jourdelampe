import { computed, inject } from '@angular/core';
import { PlayerProgress } from '../riddles/player-progress';
import { RIDDLE_PREVIEW } from '../riddles/riddle-release';
import { JUNIOR_RIDDLE_IDS } from './junior-riddle-pages';

export function injectJuniorMetaUnlocked() {
  const preview = inject(RIDDLE_PREVIEW);
  const progress = inject(PlayerProgress);
  return computed(
    () => preview || JUNIOR_RIDDLE_IDS.every((id) => progress.riddle(id)?.infoUnlocked),
  );
}
