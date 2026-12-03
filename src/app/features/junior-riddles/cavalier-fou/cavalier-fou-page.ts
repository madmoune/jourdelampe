import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JUNIOR_CAVALIER_FOU_ID } from '../../riddles/riddle-pages';
import { JuniorRiddlePage } from '../junior-riddle-page';
import { CavalierFouPlay } from './cavalier-fou-play';

@Component({
  selector: 'app-junior-cavalier-fou-page',
  imports: [JuniorRiddlePage, CavalierFouPlay],
  template: `
    <app-junior-riddle-page
      [riddleId]="riddleId"
      flavorText="L’AI a mélangé les lettres sur l’échiquier."
      answerLabel="Mot final (8 lettres)"
    >
      <ng-template><app-junior-cavalier-fou-play /></ng-template>
    </app-junior-riddle-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CavalierFouPage {
  protected readonly riddleId = JUNIOR_CAVALIER_FOU_ID;
}
