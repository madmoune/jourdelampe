import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { GameStore } from './features/riddles/game-store';
import { ParticipantStore } from './features/riddles/participant-store';

@Component({ template: '' })
class Screen {}

describe('retour à l’accueil après le méta', () => {
  it.each([
    ['team', 'alice', '/enigmes', '/', true],
    ['team', 'alice', '/apercu-ia/enigmes', '/apercu-ia', true],
    ['individual', 'bob', '/enigmes', '/', true],
    ['individual', 'alice', '/enigmes', '/enigmes', true],
    ['team', 'alice', '/gestion-enigmes', '/gestion-enigmes', true],
    ['team', 'alice', '/avancement-equipe', '/', false],
    ['team', 'alice', '/apercu-ia/avancement-equipe', '/apercu-ia', false],
    ['individual', 'alice', '/enigmes', '/enigmes', false],
  ] as const)(
    '%s, réponse de %s depuis %s',
    async (mode, participantId, start, expected, player) => {
      const riddles = signal<{ id: string; solutions: { participantId: string }[] }[]>([]);
      TestBed.configureTestingModule({
        providers: [
          provideRouter([{ path: '**', component: Screen }]),
          {
            provide: GameStore,
            useValue: {
              ready: signal(true),
              mode: signal(mode),
              round: signal({ id: 'one' }),
              riddles,
            },
          },
          {
            provide: ParticipantStore,
            useValue: {
              participant: signal(player ? { id: 'bob' } : null),
              canSolve: signal(player),
            },
          },
        ],
      });
      const fixture = TestBed.createComponent(App);
      const router = TestBed.inject(Router);
      await router.navigateByUrl(start);
      await fixture.whenStable();
      riddles.set([{ id: 'meta', solutions: [{ participantId }] }]);
      await fixture.whenStable();
      expect(router.url).toBe(expected);
      await router.navigateByUrl(start);
      riddles.update((entries) => [...entries]);
      await fixture.whenStable();
      expect(router.url).toBe(start);
    },
  );
});
