import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { AnonymousSession } from '../../../core/services/anonymous-session';
import { FirebaseRest } from '../../../core/services/firebase-rest';
import { GameMode } from '../../riddles/game.model';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';
import { RiddleAttempts } from '../../riddles/riddle-attempts';
import { FOURCHETTE_ID, JUNIOR_META_ID, META_ID } from '../../riddles/riddle-pages';
import { RiddleSubmissions } from '../../riddles/riddle-submissions';
import { JUNIOR_RIDDLE_IDS } from '../junior-riddle-pages';
import { MetaPage } from './meta-page';

const path = '/enigmes-juniors/hommage-a-mon-pere';
const adultKey = 'jdl-meta-v2:alice:one';
const juniorKey = 'jdl-junior-meta-v2:alice:one';
const previousJuniorKey = 'jdl-junior-meta-v1:alice:one';
const riddle = (id: string, solver?: string) => ({
  id,
  solutions: solver ? [{ participantId: solver, solvedAt: 0 }] : [],
});

describe('méta du parcours junior', () => {
  const round = signal({ id: 'one' });
  const mode = signal<GameMode>('team');
  const riddles = signal<ReturnType<typeof riddle>[]>([]);
  const submit = vi.fn<(id: string, answer: string) => Promise<boolean>>();

  beforeEach(() => {
    round.set({ id: 'one' });
    mode.set('team');
    riddles.set([]);
    submit.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: RiddleAttempts, useValue: { attempts: signal([]) } },
        { provide: RiddleSubmissions, useValue: { submit } },
        {
          provide: GameStore,
          useValue: { ready: signal(true), error: signal(''), riddles, mode, round },
        },
        {
          provide: ParticipantStore,
          useValue: {
            participant: signal({ id: 'alice', name: 'Alice' }),
            canSolve: signal(true),
            loading: signal(false),
            saving: signal(false),
            error: signal(''),
            retry: vi.fn(),
          },
        },
        { provide: AnonymousSession, useValue: { token: vi.fn() } },
        { provide: FirebaseRest, useValue: { read: vi.fn() } },
      ],
    });
  });

  afterEach(() => {
    localStorage.removeItem(adultKey);
    localStorage.removeItem(juniorKey);
    localStorage.removeItem(previousJuniorKey);
    localStorage.removeItem('jdl-riddle-answer-v1:junior-meta:alice:one');
  });

  it('place les quatre mots et lit toutes les lettres des quatre croisements', async () => {
    localStorage.setItem(adultKey, JSON.stringify(Array<string>(18 * 16).fill('ABC')));
    riddles.set(JUNIOR_RIDDLE_IDS.map((id) => riddle(id, 'alice')));
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/apercu-ia${path}`, MetaPage);
    const page = harness.routeNativeElement!;
    expect(page.querySelector('h1')?.textContent).toBe('Méta à l’aneth');
    expect(page.textContent).toContain('Réutilise les réponses des quatre autres énigmes junior');
    const clues = [...page.querySelectorAll<HTMLButtonElement>('.clues button')];
    const initialClues = clues.map((clue) => clue.textContent);
    expect(initialClues[0]).toContain('Personne qui répare les chaussures.');
    const board = page.querySelector<HTMLElement>('.board')!;
    const fields = [...board.querySelectorAll('input')];
    expect(fields).toHaveLength(20);
    expect(fields.every((input) => input.value === '')).toBe(true);
    expect(page.querySelector('.grid-success')).toBeNull();
    expect(board.style.getPropertyValue('--columns')).toBe('7');
    expect(clues.map((clue) => clue.querySelector('.clue-length')?.textContent?.trim())).toEqual([
      '(10 lettres)',
      '(7 lettres)',
      '(9 lettres)',
      '(8 lettres)',
    ]);

    function fill(index: number, value: string): void {
      const input = page.querySelector<HTMLInputElement>(`#meta-cell-${index}`)!;
      expect(input.maxLength).toBe(value.length);
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    clues[2].click();
    expect(document.activeElement?.id).toBe('meta-cell-4');
    fill(4, 'M');
    expect(document.activeElement?.id).toBe('meta-cell-11');
    fill(11, 'U');
    expect(document.activeElement?.id).toBe('meta-cell-18');
    fill(18, 'NI');
    expect(document.activeElement?.id).toBe('meta-cell-25');
    for (const [index, value] of [
      [14, 'COR'],
      [15, 'D'],
      [16, 'O'],
      [17, 'N'],
      [19, 'E'],
      [20, 'R'],
      [21, 'N'],
      [25, 'T'],
      [28, 'I'],
      [32, 'I'],
      [35, 'CH'],
      [36, 'I'],
      [37, 'F'],
      [38, 'F'],
      [39, 'ON'],
      [42, 'E'],
      [46, 'S'],
    ] as const) {
      fill(index, value);
    }
    harness.detectChanges();

    expect(clues.map((clue) => clue.textContent)).toEqual(initialClues);
    expect(page.querySelector('.grid-success')?.textContent).toContain('Grille valide');
    const pieces = () =>
      [...page.querySelectorAll<HTMLInputElement>('.crossing input')].map((input) => input.value);
    expect(pieces()).toEqual(['COR', 'NI', 'CH', 'ON']);
    expect(pieces().join('')).toBe('CORNICHON');
    expect(
      [4, 11, 18, 25, 32, 39, 46]
        .map((index) => page.querySelector<HTMLInputElement>(`#meta-cell-${index}`)!.value)
        .join(''),
    ).toBe('MUNITIONS');
    round.set({ id: 'two' });
    harness.detectChanges();
    expect(pieces()).toEqual(['', '', '', '']);
    round.set({ id: 'one' });
    harness.detectChanges();
    expect(pieces().join('')).toBe('CORNICHON');
    expect(JSON.parse(localStorage.getItem(adultKey)!)[7]).toBe('ABC');
  });

  it.each([
    ['M', ''],
    ['MU', 'U'],
  ])(
    'restaure le brouillon lorsque l’ancienne première case contient %s',
    async (saved, second) => {
      const previous = Array<string>(42).fill('');
      previous[4] = saved;
      previous[7] = 'COR';
      previous[32] = 'ON';
      localStorage.setItem(previousJuniorKey, JSON.stringify(previous));
      riddles.set(JUNIOR_RIDDLE_IDS.map((id) => riddle(id, 'alice')));
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(`/apercu-ia${path}`, MetaPage);
      const page = harness.routeNativeElement!;
      const read = (index: number) =>
        page.querySelector<HTMLInputElement>(`#meta-cell-${index}`)!.value;

      expect([read(4), read(11), read(14), read(39)]).toEqual(['M', second, 'COR', 'ON']);
    },
  );

  it('garde le méta verrouillé dans l’aperçu sans résolution junior', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/apercu-ia${path}`);
    const page = harness.routeNativeElement!;

    expect(page.querySelector('.meta-status')?.textContent).toContain('Résous les 4 énigmes');
    expect(page.querySelector('.meta-status .puzzle-link')).toBeNull();
  });

  it('déverrouille le méta public après les quatre énigmes selon le mode et soumet au dossier junior', async () => {
    const adult = riddle(META_ID, 'alice');
    const junior = riddle(JUNIOR_META_ID);
    const batch = JUNIOR_RIDDLE_IDS.map((id) => riddle(id, 'bob'));
    riddles.set([...batch.slice(1), riddle(FOURCHETTE_ID, 'bob'), adult, junior]);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(path);
    let page = harness.routeNativeElement!;
    expect(page.querySelector('.meta-status')?.textContent).toContain('Résous les 4 énigmes');
    expect(page.querySelector('app-junior-meta-grid')).toBeNull();

    riddles.set([...batch, adult, junior]);
    harness.detectChanges();
    expect(page.querySelector('.meta-status .puzzle-link')).not.toBeNull();
    mode.set('individual');
    harness.detectChanges();
    expect(page.querySelector('.meta-status')?.textContent).toContain('Verrouillé');
    riddles.set([...JUNIOR_RIDDLE_IDS.map((id) => riddle(id, 'alice')), adult, junior]);
    harness.detectChanges();
    await harness.navigateByUrl(path, MetaPage);
    page = harness.routeNativeElement!;
    expect(page.querySelector('app-junior-meta-grid')).not.toBeNull();

    const dialog = page.querySelector('dialog')!;
    Object.defineProperty(dialog, 'showModal', {
      value: () => {
        dialog.open = true;
      },
    });
    const input = page.querySelector<HTMLInputElement>('#answer-junior-meta')!;
    input.value = 'CORNICHON';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await harness.fixture.whenStable();
    submit.mockResolvedValue(true);
    input.form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();
    expect(submit).toHaveBeenCalledExactlyOnceWith(JUNIOR_META_ID, 'CORNICHON');
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('a')?.getAttribute('href')).toBe('/enigmes-juniors#missions');
  });
});
