import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JuniorRiddlePage } from '../junior-riddle-page';
import { PIGPEN_ID } from '../../riddles/riddle-pages';
import { PigpenPlay } from './pigpen-play';

@Component({
  selector: 'app-junior-pigpen-page',
  imports: [JuniorRiddlePage, PigpenPlay],
  template: `
    <app-junior-riddle-page
      [riddleId]="riddleId"
      flavorText="C’est nono, les cochons."
      answerLabel="Réponse (7 lettres)"
    >
      <ng-template>
        <app-junior-pigpen-play />
      </ng-template>
    </app-junior-riddle-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PigpenPage {
  protected readonly riddleId = PIGPEN_ID;
}


