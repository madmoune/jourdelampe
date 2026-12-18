import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GameStore } from './game-store';
import { ParticipantStore } from './participant-store';
import { RiddleAnswer } from './riddle-answer';
import { RiddleAttempt, RiddleAttempts } from './riddle-attempts';
import { RiddleSubmissions } from './riddle-submissions';
import { RIDDLE_PREVIEW } from './riddle-release';

describe('réponse finale sans historique et fenêtre de succès', () => {
  afterEach(() => localStorage.clear());

  async function setup(
    solved = false,
    preview = false,
    includeRiddle = true,
    participantId = 'alice',
    mode: 'individual' | 'team' = 'individual',
  ) {
    const round = signal({ id: 'one', resetAt: 1 });
    const riddles = signal(
      includeRiddle
        ? [
            {
              id: 'a',
              title: 'Lampe',
              solutions: solved ? [{ participantId: 'alice' }] : [],
            },
          ]
        : [],
    );
    let confirm!: (correct: boolean) => void;
    const submit = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          confirm = resolve;
        }),
    );
    const attempts = signal<readonly RiddleAttempt[]>([]);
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
    await TestBed.configureTestingModule({
      imports: [RiddleAnswer],
      providers: [
        provideRouter([]),
        { provide: RIDDLE_PREVIEW, useValue: preview },
        {
          provide: GameStore,
          useValue: {
            ready: signal(true),
            error: signal(''),
            round,
            mode: signal<'individual' | 'team'>(mode),
            riddles,
          },
        },
        {
          provide: ParticipantStore,
          useValue: {
            participant: signal({
              id: participantId,
              name: participantId === 'bob' ? 'Bob Tremblay' : 'Alice Roy',
            }),
          },
        },
        { provide: RiddleSubmissions, useValue: { submit } },
        { provide: RiddleAttempts, useValue: { attempts } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(RiddleAnswer);
    fixture.componentRef.setInput('riddleId', 'a');
    fixture.componentRef.setInput('previewTitle', 'Lampe');
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const input = page.querySelector<HTMLInputElement>('input')!;
    const send = async () => {
      input.value = 'Lampe';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
      page
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    };
    return {
      fixture,
      page,
      round,
      attempts,
      riddles,
      confirm: (correct: boolean) => confirm(correct),
      input,
      send,
    };
  }
  it('ne charge ni n’affiche les réponses précédentes pour le joueur', async () => {
    const { page } = await setup();
    expect(page.querySelector('.history')).toBeNull();
    expect(page.textContent).not.toContain('Tes réponses précédentes');
    expect(page.querySelector('input[name="answer"]')).not.toBeNull();
  });
  it('permet de saisir une réponse dans l’aperçu même si le dossier n’est pas encore au catalogue', async () => {
    const { fixture, page, input } = await setup(false, true, false);
    expect(input.disabled).toBe(false);
    input.value = 'Réponse de test';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(input.value).toBe('Réponse de test');
    expect(page.querySelector('button')?.disabled).toBe(false);
  });
  it('ouvre le popup uniquement après confirmation d’une bonne réponse et propose le retour aux énigmes', async () => {
    const { fixture, page, send, confirm } = await setup();
    await send();
    expect(page.querySelector('dialog')!.open).toBe(false);
    confirm(true);
    await fixture.whenStable();
    expect(page.querySelector('dialog')!.open).toBe(true);
    expect(page.querySelector('dialog a')?.getAttribute('href')).toBe('/enigmes#dossiers');
    expect(page.querySelector('dialog h2')?.textContent).toContain('Alice Roy');
    const reply = page.querySelector('.success-reply')?.textContent?.trim();
    expect(reply).toBeTruthy();
    const verdict = page.querySelector('#answer-feedback-a [role="status"]')?.textContent;
    expect(verdict).toContain('Alice Roy, réponse validée.');
    expect(verdict).toContain(reply);
    expect(localStorage.getItem('jdl-riddle-answer-v1:a:alice:one')).toBe('Lampe');
  });

  it('réaffiche la réponse validée en lecture seule quand l’énigme est déjà résolue', async () => {
    localStorage.setItem('jdl-riddle-answer-v1:a:alice:one', 'Lampe');
    const { page } = await setup(true);
    const answer = page.querySelector<HTMLInputElement>('input[readonly]');
    expect(answer?.value).toBe('Lampe');
    expect(answer?.readOnly).toBe(true);
    expect(page.querySelector('form')).toBeNull();
    expect(page.textContent).toContain('Énigme résolue');
  });

  it('récupère la réponse validée conservée par Firebase après une ancienne résolution', async () => {
    const { fixture, page, attempts } = await setup(true);
    attempts.set([
      {
        id: 'attempt-1',
        riddleId: 'a',
        participantName: 'Alice Roy',
        kind: 'answer',
        answer: 'Lampe',
        correct: true,
        roundId: 'one',
        submittedAt: 1,
      },
    ]);
    await fixture.whenStable();
    expect(page.querySelector<HTMLInputElement>('input[readonly]')?.value).toBe('Lampe');
  });

  it('ouvre le popup du méta pour tous les joueurs après une résolution d’équipe', async () => {
    const { fixture, page, riddles } = await setup(false, false, true, 'bob', 'team');
    fixture.componentRef.setInput('riddleId', 'meta');
    fixture.componentRef.setInput('previewTitle', 'Hommage à mon père (méta)');
    await fixture.whenStable();
    expect(page.querySelector('dialog')!.open).toBe(false);

    riddles.set([
      {
        id: 'meta',
        title: 'Hommage à mon père (méta)',
        solutions: [{ participantId: 'alice' }],
      },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(page.querySelector('form')).toBeNull();
    expect(page.querySelector('dialog')!.open).toBe(true);
    expect(page.querySelector('.success-reply')?.textContent).toContain('Félicitations!');
    expect(page.querySelector('.success-reply')?.textContent).toContain('party et le monde');
  });
  it('ne montre pas le popup pour une réponse incorrecte', async () => {
    const { fixture, page, send, confirm } = await setup();
    await send();
    confirm(false);
    await fixture.whenStable();
    expect(page.querySelector('dialog')!.open).toBe(false);
    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'ce n’est pas la bonne réponse',
    );
  });
  it('change de réplique à chaque mauvaise réponse en conservant le nom du joueur', async () => {
    const { fixture, page, send, confirm } = await setup();
    await send();
    confirm(false);
    await fixture.whenStable();
    const first = page.querySelector('[role="alert"]')!.textContent;
    await send();
    confirm(false);
    await fixture.whenStable();
    const second = page.querySelector('[role="alert"]')!.textContent;
    expect(second).not.toBe(first);
    expect(first).toContain('Alice Roy');
    expect(second).toContain('Alice Roy');
    expect(page.querySelector('dialog')!.open).toBe(false);
  });
  it('ignore une confirmation reçue après une remise à zéro', async () => {
    const { fixture, page, round, send, confirm, input } = await setup();
    await send();
    round.set({ id: 'two', resetAt: 2 });
    fixture.detectChanges();
    confirm(true);
    await fixture.whenStable();
    expect(page.querySelector('dialog')!.open).toBe(false);
    expect(page.textContent).not.toContain('réponse validée');
    expect(input.value).toBe('');
  });
});
