import { computed, DestroyRef, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { EVENT } from '../../core/config/event.config';
import { GameRiddle } from './game.model';

export const RIDDLE_PREVIEW = new InjectionToken<boolean>('RIDDLE_PREVIEW', {
  providedIn: 'root',
  factory: () => false,
});
export const RIDDLE_PREVIEW_PATH = '/apercu-ia';

export const META_PREVIEW_UNLOCKED = new InjectionToken<boolean>('META_PREVIEW_UNLOCKED', {
  providedIn: 'root',
  factory: () => false,
});

export const RIDDLE_OPEN_EARLY = new InjectionToken<boolean>('RIDDLE_OPEN_EARLY', {
  providedIn: 'root',
  factory: () => EVENT.riddlesOpenEarly,
});

export const RIDDLE_UNLOCK_INTERVAL_MS = 2 * 60 * 60 * 1000;

/** L’heure d’ouverture est fixée à Montréal, quel que soit le fuseau du navigateur. */
@Injectable({ providedIn: 'root' })
export class RiddleRelease {
  private readonly openEarly = inject(RIDDLE_OPEN_EARLY);
  private readonly now = signal(Date.now());
  readonly released = computed(
    () => this.openEarly || this.now() >= Date.parse(EVENT.riddlesOpenAt),
  );

  /**
   * Les énigmes régulières s’ouvrent dans l’ordre du catalogue, à deux heures
   * d’intervalle, sauf si la partie est passée en mode de blocage manuel.
   */
  isUnlocked(
    riddle: Pick<GameRiddle, 'order' | 'manualUnlocked'>,
    manualMode: boolean,
    preview = false,
  ): boolean {
    if (preview || this.openEarly) return true;
    if (manualMode) return riddle.manualUnlocked === true;
    return this.now() >= Date.parse(EVENT.riddlesOpenAt) + riddle.order * RIDDLE_UNLOCK_INTERVAL_MS;
  }

  constructor() {
    if (this.openEarly) return;
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}

export const requireRiddleRelease: CanMatchFn = () =>
  inject(RiddleRelease).released() || inject(Router).createUrlTree(['/']);
