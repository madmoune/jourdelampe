import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JuniorRiddlePage } from '../junior-riddle-page';
import { MANCHETTES_ID } from '../../riddles/riddle-pages';
import { ManchettesPlay } from './manchettes-play';

@Component({
  selector: 'app-junior-manchettes-page',
  imports: [JuniorRiddlePage, ManchettesPlay],
  template: `
    <app-junior-riddle-page
      [riddleId]="riddleId"
      flavorText="C’est super d’être posé."
      answerLabel="Réponse (14 lettres)"
    >
      <ng-template>
        <app-junior-manchettes-play />
      </ng-template>
    </app-junior-riddle-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManchettesPage {
  protected readonly riddleId = MANCHETTES_ID;
}


