import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';
import { JuniorZebraGrid } from './zebra-grid';
import { ZEBRA_CLUES } from './zebra.model';

@Component({
  selector: 'app-junior-zebra-play',
  imports: [JuniorZebraGrid],
  templateUrl: './zebra-play.html',
  styleUrl: './zebra-play.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuniorZebraPlay {
  private readonly participants = inject(ParticipantStore);
  private readonly game = inject(GameStore);
  protected readonly clues = ZEBRA_CLUES;
  protected readonly storageKey = computed(
    () =>
      `jdl-junior-zebra-v2:${this.participants.participant()?.id ?? 'anonymous'}:${this.game.round()?.id ?? 'preview'}`,
  );
}
