import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, InjectionToken, signal } from '@angular/core';

export const AI_PORTAL_STORAGE_KEY = 'jdl-ai-portal-revealed';
export const AI_PORTAL_PERSIST = new InjectionToken<boolean>('AI_PORTAL_PERSIST', {
  providedIn: 'root',
  factory: () => true,
});

/** Conserve le portail après un rechargement, jusqu’au retour volontaire à l’accueil original. */
@Injectable({ providedIn: 'root' })
export class AiPortalState {
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly persist = inject(AI_PORTAL_PERSIST);
  readonly revealed = signal(this.readRevealed());

  constructor() {
    effect(() => {
      if (!this.persist) return;
      try {
        const storage = this.browser?.localStorage;
        if (!storage) return;
        if (this.revealed()) storage.setItem(AI_PORTAL_STORAGE_KEY, '1');
        else storage.removeItem(AI_PORTAL_STORAGE_KEY);
      } catch {
        // Le portail reste utilisable si le stockage du navigateur est indisponible.
      }
    });
  }

  private readRevealed(): boolean {
    if (!this.persist) return false;
    try {
      return this.browser?.localStorage.getItem(AI_PORTAL_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }
}
