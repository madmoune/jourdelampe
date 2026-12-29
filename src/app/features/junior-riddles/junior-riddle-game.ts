import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RiddleAnswer } from '../riddles/riddle-answer';
import { RiddleSpoiler } from '../riddles/riddle-spoiler';
import { PlayerProgress } from '../riddles/player-progress';
import {
  JUNIOR_CAVALIER_FOU_ID,
  JUNIOR_META_ID,
  JUNIOR_PIGPEN_ID,
  JUNIOR_SUDOKU_ID,
  JUNIOR_ZEBRA_ID,
} from '../riddles/riddle-pages';
import { RiddleRelease, RIDDLE_PREVIEW, RIDDLE_PREVIEW_PATH } from '../riddles/riddle-release';
import { RiddleResults } from '../riddles/riddle-results';
import { GameStore } from '../riddles/game-store';
import { ParticipantStore } from '../riddles/participant-store';
import { injectJuniorMetaUnlocked } from './junior-player-progress';
import { JUNIOR_RIDDLE_IDS, JUNIOR_RIDDLE_PAGES, juniorRiddlePage } from './junior-riddle-pages';

const PREVIEW_RIDDLES = [
  {
    id: JUNIOR_CAVALIER_FOU_ID,
    title: JUNIOR_RIDDLE_PAGES[JUNIOR_CAVALIER_FOU_ID].title,
    prompt: 'Dix mots cachés à trouver en sautant comme un cavalier.',
    order: 0,
  },
  {
    id: JUNIOR_PIGPEN_ID,
    title: JUNIOR_RIDDLE_PAGES[JUNIOR_PIGPEN_ID].title,
    prompt: 'Sept nonogrammes à remplir pour révéler le mot final.',
    order: 1,
  },
  {
    id: JUNIOR_SUDOKU_ID,
    title: JUNIOR_RIDDLE_PAGES[JUNIOR_SUDOKU_ID].title,
    prompt: 'Un sudoku et neuf poses à déchiffrer. Aperçu du dossier.',
    order: 2,
  },
  {
    id: JUNIOR_ZEBRA_ID,
    title: JUNIOR_RIDDLE_PAGES[JUNIOR_ZEBRA_ID].title,
    prompt: 'Les repas de la cantine se mélangent. Retrouve qui a mangé quoi.',
    order: 3,
  },
];

@Component({
  selector: 'app-junior-riddle-game',
  imports: [RouterLink, RiddleAnswer, RiddleSpoiler, RiddleResults],
  templateUrl: './junior-riddle-game.html',
  styleUrl: './junior-riddle-game.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuniorRiddleGame {
  readonly canPlay = input(false);
  private readonly preview = inject(RIDDLE_PREVIEW);
  protected readonly pagePrefix = this.preview ? RIDDLE_PREVIEW_PATH : '';
  protected readonly game = inject(GameStore);
  protected readonly progress = inject(PlayerProgress);
  private readonly release = inject(RiddleRelease);
  private readonly participants = inject(ParticipantStore);
  protected readonly pageFor = juniorRiddlePage;
  protected readonly metaId = JUNIOR_META_ID;
  protected readonly metaPage = JUNIOR_RIDDLE_PAGES[JUNIOR_META_ID];
  protected readonly metaUnlocked = injectJuniorMetaUnlocked();
  protected readonly total = computed(() => JUNIOR_RIDDLE_IDS.length);
  protected readonly slots = computed(() => {
    return JUNIOR_RIDDLE_IDS.map((id) => {
      const existing = this.progress.riddle(id);
      if (existing) return existing;
      if (!this.preview) return null;
      const draft = PREVIEW_RIDDLES.find((riddle) => riddle.id === id);
      return draft ? { ...draft, solutions: [], solvedByMe: false, infoUnlocked: false } : null;
    });
  });
  protected readonly revealContext = computed(
    () => `${this.participants.participant()?.id}:${this.game.round()?.id}:${this.game.mode()}`,
  );

  protected isUnlocked(riddle: {
    readonly id: string;
    readonly manualUnlocked?: boolean;
  }): boolean {
    return this.release.isUnlocked(riddle, riddle.id);
  }
}
