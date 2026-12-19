import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { GameTimePipe } from '../riddles/game-time.pipe';
import { GameMode } from '../riddles/game.model';
import { isAdultRegularRiddle } from '../riddles/riddle-pages';
import { GameAdminSession } from './game-admin-session';
import { GameAdminStore } from './game-admin-store';

interface RiddleStatusChange {
  readonly id: string;
  readonly title: string;
  readonly resolved: boolean;
}

@Component({
  selector: 'app-game-dashboard',
  imports: [FormsModule, RouterLink, GameTimePipe],
  providers: [GameAdminSession, GameAdminStore],
  templateUrl: './game-dashboard.html',
  styleUrl: './game-dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-nosnippet]': 'true' },
})
export class GameDashboard {
  protected readonly store = inject(GameAdminStore);
  protected readonly password = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly resetStep = signal<0 | 1 | 2>(0);
  protected readonly resetText = signal('');
  protected readonly playerToRemove = signal<{ id: string; name: string } | null>(null);
  protected readonly riddleStatusChange = signal<RiddleStatusChange | null>(null);
  protected readonly revealedRiddleAnswers = signal<ReadonlySet<string>>(new Set());
  protected readonly syncState = computed<'live' | 'loading' | 'error'>(() => {
    if (this.store.error() || this.store.game.error()) return 'error';
    if (this.store.loading() || !this.store.game.ready()) return 'loading';
    return 'live';
  });
  private readonly resetPanel = viewChild<ElementRef<HTMLElement>>('resetPanel');
  private readonly removePlayerDialog =
    viewChild<ElementRef<HTMLDialogElement>>('removePlayerDialog');
  private readonly riddleStatusDialog =
    viewChild<ElementRef<HTMLDialogElement>>('riddleStatusDialog');

  constructor() {
    afterRenderEffect(() => {
      if (this.resetStep()) this.resetPanel()?.nativeElement.focus({ preventScroll: true });
      const dialog = this.removePlayerDialog()?.nativeElement;
      if (this.playerToRemove() && dialog && !dialog.open) dialog.showModal();
      else if (!this.playerToRemove() && dialog?.open) dialog.close();
      const riddleDialog = this.riddleStatusDialog()?.nativeElement;
      if (this.riddleStatusChange() && riddleDialog && !riddleDialog.open) riddleDialog.showModal();
      else if (!this.riddleStatusChange() && riddleDialog?.open) riddleDialog.close();
    });
  }

  protected async login(): Promise<void> {
    await this.perform(async () => {
      await this.store.login(this.password());
      this.password.set('');
    });
  }

  protected async logout(): Promise<void> {
    await this.perform(async () => {
      await this.store.logout();
      this.cancelReset();
      this.cancelRiddleStatusChange();
      this.revealedRiddleAnswers.set(new Set());
    });
  }

  protected isRiddleAnswerVisible(id: string): boolean {
    return this.revealedRiddleAnswers().has(id);
  }

  protected toggleRiddleAnswer(id: string): void {
    if (this.busy()) return;
    this.revealedRiddleAnswers.update((revealed) => {
      const next = new Set(revealed);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected startReset(): void {
    if (this.busy()) return;
    this.cancelRiddleStatusChange();
    this.error.set('');
    this.message.set('');
    this.resetText.set('');
    this.resetStep.set(1);
  }

  protected async changeMode(mode: GameMode): Promise<void> {
    if (!this.store.game.ready() || this.store.game.mode() === mode) return;
    await this.perform(async () => {
      await this.store.setMode(mode);
      this.message.set(
        `Mode ${mode === 'team' ? 'en équipe' : 'individuel'} activé. Les réussites sont conservées.`,
      );
    });
  }

  protected async changeUnlockMode(enabled: boolean): Promise<void> {
    if (!this.store.game.ready() || this.store.game.manualUnlock?.() === enabled) return;
    await this.perform(async () => {
      await this.store.setManualUnlock(enabled);
      this.message.set(
        enabled
          ? 'Blocage manuel activé. Débloque les énigmes une par une pour les joueurs.'
          : 'Déblocage automatique activé. Les énigmes s’ouvrent toutes les deux heures.',
      );
    });
  }

  protected isManualUnlockable(riddle: {
    readonly id: string;
    readonly configured: boolean;
  }): boolean {
    return riddle.configured && isAdultRegularRiddle(riddle.id);
  }

  protected async toggleRiddleUnlock(riddle: {
    readonly id: string;
    readonly title: string;
    readonly manualUnlocked?: boolean;
  }): Promise<void> {
    if (this.busy() || !this.store.game.manualUnlock?.()) return;
    const unlocked = riddle.manualUnlocked !== true;
    await this.perform(async () => {
      await this.store.setRiddleUnlocked(riddle.id, unlocked);
      this.message.set(
        unlocked
          ? `« ${riddle.title} » est maintenant débloquée pour les joueurs.`
          : `« ${riddle.title} » est maintenant verrouillée pour les joueurs.`,
      );
    });
  }

  protected cancelReset(): void {
    this.resetStep.set(0);
    this.resetText.set('');
  }

  protected startRemovePlayer(player: { id: string; name: string }): void {
    if (this.busy()) return;
    this.cancelReset();
    this.cancelRiddleStatusChange();
    this.error.set('');
    this.message.set('');
    this.playerToRemove.set(player);
  }

  protected cancelRemovePlayer(): void {
    if (this.busy()) return;
    this.playerToRemove.set(null);
  }

  protected async confirmRemovePlayer(): Promise<void> {
    const player = this.playerToRemove();
    if (!player) return;
    await this.perform(async () => {
      await this.store.removePlayer(player.id);
      this.playerToRemove.set(null);
      this.message.set(`Le joueur ${player.name} a été supprimé.`);
    });
  }

  protected startRiddleStatusChange(id: string, title: string, resolved: boolean): void {
    if (this.busy()) return;
    this.cancelReset();
    this.playerToRemove.set(null);
    this.error.set('');
    this.message.set('');
    this.riddleStatusChange.set({ id, title, resolved });
  }

  protected cancelRiddleStatusChange(): void {
    if (this.busy()) return;
    this.riddleStatusChange.set(null);
  }

  protected async confirmRiddleStatusChange(): Promise<void> {
    const change = this.riddleStatusChange();
    if (!change) return;
    await this.perform(async () => {
      await this.store.setRiddleResolved(change.id, change.resolved);
      this.riddleStatusChange.set(null);
      this.message.set(
        change.resolved
          ? `« ${change.title} » est maintenant marquée comme résolue manuellement.`
          : `« ${change.title} » est de nouveau non résolue et peut être résolue à nouveau.`,
      );
    });
  }

  protected async confirmReset(): Promise<void> {
    if (this.resetStep() !== 2 || this.resetText().trim() !== 'RÉINITIALISER') return;
    await this.perform(async () => {
      await this.store.reset();
      this.cancelReset();
      this.message.set(
        'Le jeu a été réinitialisé. Toutes les énigmes sont à nouveau non résolues.',
      );
    });
  }

  private async perform(action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      await action();
    } catch (error: unknown) {
      this.error.set(error instanceof Error ? error.message : 'L’opération a échoué. Réessaie.');
    } finally {
      this.busy.set(false);
    }
  }
}
