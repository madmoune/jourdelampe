import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JuniorRiddlePage } from '../junior-riddle-page';
import { JUNIOR_PIGPEN_ID } from '../../riddles/riddle-pages';
import { PigpenPlay } from './pigpen-play';

@Component({
  selector: 'app-junior-pigpen-page',
  imports: [JuniorRiddlePage, PigpenPlay],
  template: `
    <app-junior-riddle-page
      [riddleId]="riddleId"
      flavorText="Résous les sept nonogrammes pour révéler le mot final."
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
  protected readonly riddleId = JUNIOR_PIGPEN_ID;
}


