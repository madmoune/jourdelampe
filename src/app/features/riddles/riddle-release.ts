import { inject, Injectable, InjectionToken } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanMatchFn, Router } from '@angular/router';
import { combineLatest, filter, map, take } from 'rxjs';
import { GameRiddle } from './game.model';
import { GameStore } from './game-store';
import { injectJuniorMetaUnlocked, injectMetaUnlocked } from './player-progress';
import {
  isJuniorRegularRiddle,
  JUNIOR_META_ID,
  JUNIOR_RIDDLES_PATH,
  META_ID,
  RIDDLE_LIST_PATH,
} from './riddle-pages';

export const RIDDLE_PREVIEW = new InjectionToken<boolean>('RIDDLE_PREVIEW', {
  providedIn: 'root',
  factory: () => false,
});
export const RIDDLE_PREVIEW_PATH = '/apercu-ia';

export const META_PREVIEW_UNLOCKED = new InjectionToken<boolean>('META_PREVIEW_UNLOCKED', {
  providedIn: 'root',
  factory: () => false,
});

@Injectable({ providedIn: 'root' })
export class RiddleRelease {
  isUnlocked(riddle: Pick<GameRiddle, 'manualUnlocked'>, riddleId = ''): boolean {
    return isJuniorRegularRiddle(riddleId)
      ? riddle.manualUnlocked !== false
      : riddle.manualUnlocked === true;
  }
}

export const requireRiddleAccess: CanMatchFn = (route) => {
  const preview = inject(RIDDLE_PREVIEW);

  const id = route.data?.['riddleId'];
  if (typeof id !== 'string') return true;

  const game = inject(GameStore);
  const router = inject(Router);
  const release = inject(RiddleRelease);
  const metaUnlocked =
    id === META_ID
      ? injectMetaUnlocked()
      : id === JUNIOR_META_ID
        ? injectJuniorMetaUnlocked()
        : undefined;
  const canAccess = () => {
    if (!game.ready()) return false;
    if (id === META_ID || id === JUNIOR_META_ID) return metaUnlocked?.() ?? false;
    const catalog = game.catalog?.() ?? [];
    const riddle = catalog.find((entry) => entry.id === id);
    if (!riddle && preview) return true;
    return !!riddle && release.isUnlocked(riddle, id);
  };
  const listPath =
    id === JUNIOR_META_ID || isJuniorRegularRiddle(id) ? JUNIOR_RIDDLES_PATH : RIDDLE_LIST_PATH;
  const redirect = () =>
    router.createUrlTree([preview ? RIDDLE_PREVIEW_PATH + listPath : listPath]);

  if (game.ready()) return canAccess() || redirect();

  return combineLatest([toObservable(game.ready), toObservable(game.error)]).pipe(
    filter(([ready, error]) => ready || !!error),
    take(1),
    map(([ready]) => (ready && canAccess() ? true : redirect())),
  );
};
