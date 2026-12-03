import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  inject,
  input,
  TemplateRef,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GameStore } from '../riddles/game-store';
import { ParticipantStore } from '../riddles/participant-store';
import { RiddleAnswer } from '../riddles/riddle-answer';
import { RIDDLE_PREVIEW, RIDDLE_PREVIEW_PATH } from '../riddles/riddle-release';
import { JUNIOR_RIDDLE_LIST_PATH, juniorRiddlePage } from './junior-riddle-pages';

@Component({
  selector: 'app-junior-riddle-page',
  imports: [NgTemplateOutlet, RouterLink, RiddleAnswer],
  templateUrl: './junior-riddle-page.html',
  styleUrls: ['./junior-riddle-layout.scss', './junior-riddle-page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuniorRiddlePage {
  readonly riddleId = input.required<string>();
  readonly title = input('');
  readonly flavorText = input('');
  readonly flavorTextHtml = input('');
  readonly answerLabel = input('Réponse');
  readonly answerHint = input('');
  readonly accessNotice = input('');
  protected readonly pageTitle = computed(
    () => this.title() || juniorRiddlePage(this.riddleId())?.title || 'Énigme',
  );
  protected readonly content = contentChild.required(TemplateRef<unknown>);
  protected readonly listPath =
    (inject(RIDDLE_PREVIEW) ? RIDDLE_PREVIEW_PATH : '') + JUNIOR_RIDDLE_LIST_PATH;
  protected readonly participants = inject(ParticipantStore);
  protected readonly game = inject(GameStore);
  protected readonly router = inject(Router);
}
