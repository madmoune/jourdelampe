import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  effect,
  inject,
  input,
  TemplateRef,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { GameStore } from './game-store';
import { ParticipantStore } from './participant-store';
import { RiddleAnswer } from './riddle-answer';
import { isAdultRegularRiddle, riddlePage, RIDDLE_LIST_PATH } from './riddle-pages';
import { RiddleRelease, RIDDLE_PREVIEW, RIDDLE_PREVIEW_PATH } from './riddle-release';

/** Gabarit commun aux titres, textes d’ambiance et formulaires de réponse. */
@Component({
  selector: 'app-riddle-page',
  imports: [NgTemplateOutlet, RouterLink, RiddleAnswer],
  templateUrl: './riddle-page.html',
  styleUrls: ['./riddle-layout.scss', './riddle-page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RiddlePage {
  readonly riddleId = input.required<string>();
  readonly title = input('');
  readonly flavorText = input('');
  readonly flavorTextHtml = input('');
  readonly answerLabel = input('Réponse');
  readonly answerHint = input('');
  readonly accessNotice = input('');
  protected readonly pageTitle = computed(
    () => this.title() || riddlePage(this.riddleId())?.title || 'Énigme',
  );
  protected readonly content = contentChild.required(TemplateRef<unknown>);
  private readonly preview = inject(RIDDLE_PREVIEW);
  protected readonly listPath = (this.preview ? RIDDLE_PREVIEW_PATH : '') + RIDDLE_LIST_PATH;
  protected readonly participants = inject(ParticipantStore);
  protected readonly game = inject(GameStore);
  private readonly release = inject(RiddleRelease);
  protected readonly router = inject(Router);
  protected readonly unlockNotice = computed(() => {
    const id = this.riddleId();
    if (!isAdultRegularRiddle(id)) return '';
    const manualMode = this.game.manualUnlock?.();
    if (this.preview && !manualMode) return '';

    const ready = this.game.ready?.();
    if (ready !== true) return '';
    const catalog = this.game.catalog?.();
    if (!catalog) return '';
    const riddle = catalog.find((entry) => entry.id === id);
    if (!riddle) return 'Cette énigme n’est pas encore disponible.';

    // Les anciens doublures de test et les intégrations sans réglage restent accessibles.
    if (manualMode === undefined) return '';
    return this.release.isUnlocked(riddle, manualMode, this.preview)
      ? ''
      : 'Cette énigme est verrouillée pour le moment.';
  });

  constructor() {
    effect(() => {
      if (this.unlockNotice() && this.game.manualUnlock?.()) {
        void this.router.navigateByUrl(this.listPath, { replaceUrl: true });
      }
    });
  }
}
