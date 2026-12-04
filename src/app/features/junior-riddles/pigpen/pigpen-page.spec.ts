import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';
import { RiddleAttempts } from '../../riddles/riddle-attempts';
import { JUNIOR_PIGPEN_ID } from '../../riddles/riddle-pages';
import { RiddleSubmissions } from '../../riddles/riddle-submissions';
import { PigpenPage } from './pigpen-page';

const path = '/apercu-ia/enigmes-juniors/la-porcherie';
const storageKey = 'jdl-junior-pigpen-v2:alice:one';
const solutions = [
  ['01111', '10000', '10000', '10000', '01111'],
  ['10001', '10001', '11111', '10001', '10001'],
  ['11111', '00100', '00100', '00100', '11111'],
  ['11111', '10000', '11110', '10000', '10000'],
  ['11111', '10000', '11100', '10000', '10000'],
  ['01110', '11011', '10001', '11011', '01110'],
  ['10001', '11001', '10101', '10011', '10001'],
] as const;

describe('C’est nono junior', () => {
  const round = signal({ id: 'one' });
  const submit = vi.fn<(id: string, answer: string) => Promise<boolean>>();

  beforeEach(() => {
    round.set({ id: 'one' });
    submit.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: RiddleAttempts, useValue: { attempts: signal([]) } },
        { provide: RiddleSubmissions, useValue: { submit } },
        {
          provide: GameStore,
          useValue: {
            ready: signal(true),
            error: signal(''),
            round,
            riddles: signal([{ id: JUNIOR_PIGPEN_ID, solutions: [] }]),
          },
        },
        {
          provide: ParticipantStore,
          useValue: {
            participant: signal({ id: 'alice', name: 'Alice' }),
            canSolve: signal(true),
            loading: signal(false),
          },
        },
      ],
    });
  });

  afterEach(() => {
    localStorage.removeItem(storageKey);
    localStorage.removeItem('jdl-riddle-answer-v1:junior-pigpen:alice:one');
  });

  async function openPuzzle() {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(path, PigpenPage);
    return { harness, page: harness.routeNativeElement! };
  }

  it('affiche sept grilles 5 × 5 et explique directement le nonogramme', async () => {
    const { harness, page } = await openPuzzle();

    expect(page.querySelector('h1')?.textContent).toBe('C’est nono');
    expect(page.querySelectorAll('.pen')).toHaveLength(7);
    expect(page.querySelectorAll('.cell')).toHaveLength(7 * 5 * 5);
    expect(page.querySelector('.nonogram-rules')?.textContent).toContain(
      'Comment fonctionne un nonogramme?',
    );
    expect(page.querySelector('.nonogram-rules')?.textContent).toContain(
      'Quand il y a plusieurs nombres',
    );
    expect(page.querySelector('.nonogram-example')?.textContent).toContain(
      'Exemple de nonogramme complété',
    );
    expect(page.querySelectorAll('.example-cell')).toHaveLength(25);
    expect(page.querySelectorAll('.example-cell.filled')).toHaveLength(16);
    expect(page.querySelector('.cheatsheet-link')).toBeNull();

    const firstCell = page.querySelector<HTMLButtonElement>('.cell')!;
    firstCell.click();
    harness.detectChanges();
    expect(firstCell.classList.contains('filled')).toBe(true);
    expect(firstCell.textContent.trim()).toBe('');
    expect(firstCell.getAttribute('aria-label')).toContain('remplie');
    expect(page.querySelector('.pig-face')).toBeNull();
  });

  it('valide les sept grilles et soumet la réponse junior indépendante', async () => {
    const { harness, page } = await openPuzzle();
    const cells = (pen: number) =>
      [...page.querySelectorAll<HTMLButtonElement>(`.pen:nth-of-type(${pen + 1}) .cell`)];

    for (const [pen, solution] of solutions.entries()) {
      solution.join('').split('').forEach((filled, index) => {
        if (filled === '1') cells(pen)[index].click();
        harness.detectChanges();
      });
    }

    expect(page.querySelectorAll('.pen.complete')).toHaveLength(7);
    expect(page.querySelectorAll('.completion-badge')).toHaveLength(7);

    const dialog = page.querySelector('dialog')!;
    Object.defineProperty(dialog, 'showModal', {
      value: () => {
        dialog.open = true;
      },
    });
    submit.mockResolvedValue(true);
    const field = page.querySelector<HTMLInputElement>('#answer-junior-pigpen')!;
    field.value = 'CHIFFON';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await harness.fixture.whenStable();
    field.form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();

    expect(submit).toHaveBeenCalledExactlyOnceWith(JUNIOR_PIGPEN_ID, 'CHIFFON');
    expect(dialog.open).toBe(true);
  });
});
