import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { GameStore } from './game-store';
import { ParticipantStore } from './participant-store';
import { RiddlePage } from './riddle-page';
import { ZEBRA_ID } from './riddle-pages';

@Component({
  standalone: true,
  imports: [RiddlePage],
  template:
    '<app-riddle-page [riddleId]="riddleId"><ng-template>Le contenu de l’énigme</ng-template></app-riddle-page>',
})
class RiddlePageHost {
  readonly riddleId = ZEBRA_ID;
}

describe('accès direct à une énigme', () => {
  it('affiche le verrouillage manuel au lieu du formulaire de réponse', async () => {
    TestBed.configureTestingModule({
      imports: [RiddlePageHost],
      providers: [
        provideRouter([{ path: 'enigmes', component: RiddlePageHost }]),
        {
          provide: ParticipantStore,
          useValue: {
            loading: signal(false),
            canSolve: signal(true),
            participant: signal({ id: 'alice', name: 'Alice' }),
            error: signal(''),
          },
        },
        {
          provide: GameStore,
          useValue: {
            ready: signal(true),
            error: signal(''),
            manualUnlock: signal(true),
            catalog: signal([
              {
                id: ZEBRA_ID,
                title: 'Zebra Pretzel',
                prompt: '',
                order: 0,
                manualUnlocked: false,
              },
            ]),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(RiddlePageHost);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelector('.access-notice')?.textContent).toContain(
      'Cette énigme est verrouillée',
    );
    expect(page.querySelector('app-riddle-answer')).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/enigmes');
  });
});
