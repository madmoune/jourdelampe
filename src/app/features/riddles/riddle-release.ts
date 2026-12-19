import { computed, DestroyRef, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanMatchFn, Router } from '@angular/router';
import { combineLatest, filter, map, take } from 'rxjs';
import { EVENT } from '../../core/config/event.config';
import { GameRiddle } from './game.model';
import { GameStore } from './game-store';
import { injectMetaUnlocked } from './player-progress';
import { META_ID, RIDDLE_LIST_PATH } from './riddle-pages';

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
    if (this.openEarly) return true;
    if (manualMode) return riddle.manualUnlocked === true;
    if (preview) return true;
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

export const requireRiddleAccess: CanMatchFn = (route) => {
  const preview = inject(RIDDLE_PREVIEW);

  const id = route.data?.['riddleId'];
  if (typeof id !== 'string') return true;

  const game = inject(GameStore);
  const router = inject(Router);
  const release = inject(RiddleRelease);
  const metaUnlocked = id === META_ID ? injectMetaUnlocked() : undefined;
  const canAccess = () => {
    if (!game.ready()) return false;
    if (id === META_ID) return metaUnlocked?.() ?? false;
    const riddle = game.catalog().find((entry) => entry.id === id);
    const manualMode = game.manualUnlock?.();
    return (
      manualMode === undefined || (!!riddle && release.isUnlocked(riddle, manualMode, preview))
    );
  };
  const redirect = () =>
    router.createUrlTree([preview ? RIDDLE_PREVIEW_PATH + RIDDLE_LIST_PATH : RIDDLE_LIST_PATH]);

  if (game.ready()) return canAccess() || redirect();

  return combineLatest([toObservable(game.ready), toObservable(game.error)]).pipe(
    filter(([ready, error]) => ready || !!error),
    take(1),
    map(([ready]) => (ready && canAccess() ? true : redirect())),
  );
};
