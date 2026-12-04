import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JuniorRiddlePage } from '../junior-riddle-page';
import { JUNIOR_SUDOKU_ID } from '../../riddles/riddle-pages';
import { SudokuPlay } from './sudoku-play';

@Component({
  selector: 'app-junior-sudoku-page',
  imports: [JuniorRiddlePage, SudokuPlay],
  template: `
    <app-junior-riddle-page
      [riddleId]="riddleId"
      flavorTextHtml="Quand on est dans de beaux <strong>draps</strong>, il ne faut pas y laisser sa <strong>peau</strong>."
      answerLabel="Mot final (9 lettres)"
    >
      <ng-template>
        <app-junior-sudoku-play />
      </ng-template>
    </app-junior-riddle-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SudokuPage {
  protected readonly riddleId = JUNIOR_SUDOKU_ID;
}


