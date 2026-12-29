import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';
import { JUNIOR_META_ID } from '../../riddles/riddle-pages';
import { injectJuniorMetaUnlocked } from '../junior-player-progress';
import { JuniorRiddlePage } from '../junior-riddle-page';
import { MetaGrid } from './meta-grid';

@Component({
  selector: 'app-junior-meta-page',
  imports: [MetaGrid, JuniorRiddlePage],
  template: `
    <app-junior-riddle-page
      [riddleId]="riddleId"
      answerLabel="Mot final (9 lettres)"
      [accessNotice]="accessNotice()"
      [flavorText]="flavorText"
    >
      <ng-template><app-junior-meta-grid /></ng-template>
    </app-junior-riddle-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetaPage {
  protected readonly riddleId = JUNIOR_META_ID;
  protected readonly flavorText =
    'Réutilise les réponses des quatre autres énigmes junior pour placer les mots dans la grille. Pour trouver le mot final, lis les croisements de gauche à droite, d’abord en haut, puis en bas.';
  private readonly unlocked = injectJuniorMetaUnlocked();
  private readonly game = inject(GameStore);
  private readonly participants = inject(ParticipantStore);
  protected readonly accessNotice = computed(() => {
    if (this.unlocked()) return '';
    if (this.game.error()) return this.game.error();
    if (!this.game.ready() || this.participants.loading()) return 'Chargement de l’énigme…';
    return 'Résous les quatre énigmes pour ouvrir le dossier final.';
  });
}
