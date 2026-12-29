import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { EVENT } from '../../core/config/event.config';
import { countdownUntil } from '../../core/utils/countdown';
import { AiTakeover } from './ai-takeover';
import { AiDirectory } from './ai-directory';
import { AiTransmission } from './ai-transmission';
import { AiArchives } from './ai-archives';
import { AiQuoteRotation } from './ai-quote-rotation';
import { TitleLights } from '../home/lamp-title/title-lights';
import { ParticipantStore } from '../riddles/participant-store';
import { PlayerProgress } from '../riddles/player-progress';
import { RIDDLE_LIST_PATH } from '../riddles/riddle-pages';
import { AiPortalState } from './ai-portal-state';
import { RIDDLE_PREVIEW, RIDDLE_PREVIEW_PATH } from '../riddles/riddle-release';

type TakeoverStage = 'original' | 'intrusion' | 'complete';

@Component({
  selector: 'app-ai-home',
  imports: [RouterLink, AiTakeover, AiDirectory, AiTransmission, AiArchives],
  providers: [AiQuoteRotation],
  templateUrl: './ai-home.html',
  styleUrls: ['./ai-home.scss', './ai-finale.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiHome {
  private readonly preview = inject(RIDDLE_PREVIEW);
  private readonly portal = inject(AiPortalState);
  private readonly quoteRotation = inject(AiQuoteRotation);
  private readonly titleLights = inject(TitleLights);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly timers: ReturnType<typeof setTimeout>[] = [];
  private readonly pageTitle = viewChild<ElementRef<HTMLHeadingElement>>('pageTitle');
  private readonly injector = inject(Injector);
  private focusAfterTakeover = false;
  private readonly now = signal(Date.now());
  protected readonly event = EVENT;
  protected readonly stage = signal<TakeoverStage>(
    this.preview || this.portal.revealed() ? 'complete' : 'original',
  );
  protected readonly riddlesVisible = computed(() => true);
  protected readonly finale = computed(
    () => this.riddlesVisible() && this.injector.get(PlayerProgress).finaleUnlocked(),
  );
  private readonly finaleTitle = viewChild<ElementRef<HTMLElement>>('finaleTitle');
  protected readonly riddlePath = (this.preview ? RIDDLE_PREVIEW_PATH : '') + RIDDLE_LIST_PATH;
  protected readonly animationsPaused = signal(false);
  protected readonly participantName = computed(() => {
    if (this.stage() !== 'complete' || !this.riddlesVisible()) return null;
    const players = this.injector.get(ParticipantStore);
    return players.canSolve() ? (players.participant()?.name ?? null) : null;
  });
  protected readonly remaining = computed(() => countdownUntil(EVENT.newYearAt, this.now()));
  protected readonly units = computed(() => {
    const value = this.remaining();
    return [
      { label: 'jours', value: String(value.days).padStart(2, '0') },
      { label: 'heures', value: String(value.hours).padStart(2, '0') },
      { label: 'minutes', value: String(value.minutes).padStart(2, '0') },
      { label: 'secondes', value: String(value.seconds).padStart(2, '0') },
    ];
  });

  constructor() {
    effect(() => {
      if (this.stage() === 'original' && this.titleLights.combinationMatched()) {
        this.beginTakeover();
      }
    });
    effect(() => {
      if (this.portal.revealed() && this.stage() === 'original') {
        this.clearTakeoverTimers();
        this.stage.set('complete');
      }
    });
    effect(() => {
      const captured = this.stage() === 'complete';
      this.title.setTitle(
        this.finale()
          ? 'Le Jour de l’AI — Le party est sauvé!'
          : captured
            ? 'Le Jour de l’AI — Votre party est en sursis'
            : `${EVENT.name} — ${EVENT.edition}`,
      );
      this.meta.updateTag({ name: 'theme-color', content: captured ? '#100c23' : '#181c19' });
    });
    effect(() =>
      this.quoteRotation.paused.set(this.animationsPaused() || this.stage() !== 'complete'),
    );
    effect(() => this.quoteRotation.riddlesVisible.set(this.riddlesVisible()));
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      this.clearTakeoverTimers();
    });

    afterRenderEffect(() => {
      if (this.finale()) {
        this.finaleTitle()?.nativeElement.focus({ preventScroll: true });
        this.browser?.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }
      if (this.stage() === 'complete' && this.focusAfterTakeover) {
        this.pageTitle()?.nativeElement.focus({ preventScroll: true });
        this.focusAfterTakeover = false;
      }
    });
  }

  protected beginTakeover(): void {
    if ((!this.preview && !this.titleLights.combinationMatched()) || this.stage() === 'intrusion')
      return;
    this.clearTakeoverTimers();
    this.focusAfterTakeover = true;
    this.stage.set('intrusion');
    this.browser?.scrollTo({ top: 0, behavior: 'instant' });
    if (this.prefersReducedMotion()) {
      this.finishTakeover();
      return;
    }
    this.timers.push(setTimeout(() => this.finishTakeover(), 3600));
  }

  protected finishTakeover(): void {
    if (this.stage() !== 'intrusion') return;
    this.clearTakeoverTimers();
    this.portal.revealed.set(true);
    this.stage.set('complete');
  }

  protected returnToOriginal(): void {
    this.clearTakeoverTimers();
    this.portal.revealed.set(false);
    this.titleLights.reset();
    this.focusAfterTakeover = false;
    this.stage.set('original');
  }

  private clearTakeoverTimers(): void {
    this.timers.forEach(clearTimeout);
    this.timers.length = 0;
  }

  private prefersReducedMotion(): boolean {
    return this.browser?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }
}
