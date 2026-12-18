import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { RiddleReplies } from './riddle-replies';
import { GameStore } from './game-store';
import { ParticipantStore } from './participant-store';
import { META_ID, RIDDLE_LIST_PATH } from './riddle-pages';
import { RIDDLE_PREVIEW_PATH } from './riddle-release';

@Component({
  selector: 'app-team-meta-success',
  imports: [RouterLink],
  templateUrl: './team-meta-success.html',
  styleUrl: './team-meta-success.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamMetaSuccess {
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('successDialog');
  private readonly game = inject(GameStore);
  private readonly participants = inject(ParticipantStore);
  private readonly replies = inject(RiddleReplies);
  private readonly router = inject(Router);
  private readonly previewRoute = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(({ urlAfterRedirects }) => this.isPreviewUrl(urlAfterRedirects)),
      startWith(this.isPreviewUrl(this.router.url)),
    ),
    { initialValue: this.isPreviewUrl(this.router.url) },
  );
  protected readonly visible = signal(false);
  protected readonly name = computed(() => this.participants.participant()?.name ?? '');
  protected readonly message = computed(() => this.replies.correctAnswer(META_ID));
  protected readonly listPath = RIDDLE_LIST_PATH;
  private wasSolved = false;

  constructor() {
    effect(() => {
      const solved =
        !this.previewRoute() &&
        this.game.ready() &&
        this.game.mode() === 'team' &&
        this.participants.canSolve() &&
        (this.game.riddles().find((riddle) => riddle.id === META_ID)?.solutions.length ?? 0) > 0;

      if (!solved) {
        this.wasSolved = false;
        this.visible.set(false);
        return;
      }

      if (!this.wasSolved) {
        this.wasSolved = true;
        this.visible.set(true);
      }
    });
    afterRenderEffect(() => {
      const dialog = this.dialog()?.nativeElement;
      if (this.visible() && dialog && !dialog.open) dialog.showModal();
      else if (!this.visible() && dialog?.open) dialog.close();
    });
  }

  protected close(): void {
    this.visible.set(false);
    this.dialog()?.nativeElement.close();
  }

  private isPreviewUrl(url: string): boolean {
    return url === RIDDLE_PREVIEW_PATH || url.startsWith(`${RIDDLE_PREVIEW_PATH}/`);
  }
}
