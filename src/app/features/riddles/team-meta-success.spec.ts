import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { META_ID } from './riddle-pages';
import { GameStore } from './game-store';
import { ParticipantStore } from './participant-store';
import { TeamMetaSuccess } from './team-meta-success';

describe('popup global de résolution du méta en équipe', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = true;
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = false;
      },
    });
  });

  it('ouvre le popup sur un écran quelconque quand le méta est résolu', async () => {
    const ready = signal(true);
    const mode = signal<'individual' | 'team'>('team');
    const riddles = signal<{ id: string; solutions: unknown[] }[]>([]);
    await TestBed.configureTestingModule({
      imports: [TeamMetaSuccess],
      providers: [
        provideRouter([]),
        {
          provide: GameStore,
          useValue: { ready, mode, riddles },
        },
        {
          provide: ParticipantStore,
          useValue: {
            canSolve: signal(true),
            participant: signal({ id: 'bob', name: 'Bob Tremblay' }),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(TeamMetaSuccess);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('dialog')!.open).toBe(false);

    riddles.set([{ id: META_ID, solutions: [{ participantId: 'alice' }] }]);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(page.querySelector('dialog')!.open).toBe(true);
    expect(page.querySelector('h2')?.textContent).toContain('Bob Tremblay');
    expect(page.querySelector('.success-reply')?.textContent).toContain('party et le monde');
  });

  it('réagit aussi à une résolution manuelle et reste silencieux hors du mode équipe', async () => {
    const ready = signal(true);
    const mode = signal<'individual' | 'team'>('team');
    const riddles = signal<{ id: string; solutions: unknown[] }[]>([
      { id: META_ID, solutions: [{ participantId: '__manual__' }] },
    ]);
    await TestBed.configureTestingModule({
      imports: [TeamMetaSuccess],
      providers: [
        provideRouter([]),
        { provide: GameStore, useValue: { ready, mode, riddles } },
        {
          provide: ParticipantStore,
          useValue: {
            canSolve: signal(true),
            participant: signal({ id: 'alice', name: 'Alice Roy' }),
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(TeamMetaSuccess);
    await fixture.whenStable();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);

    mode.set('individual');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
  });
});
