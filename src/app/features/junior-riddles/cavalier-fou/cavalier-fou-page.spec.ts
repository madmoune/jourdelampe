import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';
import { RiddleAttempts } from '../../riddles/riddle-attempts';
import { JUNIOR_CAVALIER_FOU_ID } from '../../riddles/riddle-pages';
import { RiddleSubmissions } from '../../riddles/riddle-submissions';
import { CavalierFouPage } from './cavalier-fou-page';

const path = '/apercu-ia/enigmes-juniors/le-cavalier-fou';
const storageKey = 'jdl-cavalier-fou-v1:alice:one';
const routesFromReference = [
  'E2 D4 B5 A7 C6 B8 D7',
  'D1 B2 A4 B6 A8',
  'E5 F7 H8 G6 H4',
  'D8 E6 G5 H7 F6 G8',
  'F2 H1 G3',
  'F1 H2 G4 E3 C2 A1 B3 C1',
  'E7 F5 D6 E4 C3 D5',
  'G1 F3 D2 C4 A5 B7',
  'G2 F4 H5 G7 E8 C7',
  'A2 B4 D3 C5',
];

describe('Le cavalier fou', () => {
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
            riddles: signal([{ id: JUNIOR_CAVALIER_FOU_ID, solutions: [] }]),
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
    localStorage.removeItem('jdl-riddle-answer-v1:junior-cavalier-fou:alice:one');
  });

  async function openPuzzle() {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(path, CavalierFouPage);
    const page = harness.routeNativeElement!;
    const tile = (coordinate: string) => {
      const row = coordinate.charCodeAt(0) - 'A'.charCodeAt(0);
      const column = Number(coordinate[1]) - 1;
      return page.querySelector<HTMLButtonElement>(`[data-cell="${row * 8 + column}"]`)!;
    };
    const follow = (sequence: string) => {
      for (const coordinate of sequence.split(' ')) {
        tile(coordinate).click();
        harness.detectChanges();
      }
    };
    return { harness, page, tile, follow };
  }

  it('affiche l’échiquier sans solution et contrôle les sauts, le clavier et la sauvegarde', async () => {
    const { harness, page, tile, follow } = await openPuzzle();
    expect(page.querySelector('h1')?.textContent).toBe('Le cavalier fou');
    expect(page.querySelectorAll('.board tr')).toHaveLength(8);
    expect(page.querySelectorAll('.board .tile')).toHaveLength(64);
    expect(page.querySelectorAll('.word-list li')).toHaveLength(10);
    expect(page.querySelectorAll('.example .landing')).toHaveLength(8);
    expect(page.querySelectorAll('.claimed, .remaining, .extraction')).toHaveLength(0);

    tile('E2').focus();
    tile('E2').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true }));
    expect(document.activeElement).toBe(tile('E3'));
    follow('E2 E3');
    expect(page.querySelector('.feedback')?.textContent).toContain('saute en L');
    expect(page.querySelector('.current-path strong')?.textContent).toBe('L');
    expect(tile('D4').classList.contains('destination')).toBe(true);

    follow('D4');
    expect(page.querySelector('.current-path strong')?.textContent).toBe('LI');
    page.querySelector<HTMLButtonElement>('.path-actions button')!.click();
    harness.detectChanges();
    expect(page.querySelector('.current-path strong')?.textContent).toBe('L');
    follow('D4 B5 A7 C6 B8 D7');
    expect(page.querySelectorAll('.tile.claimed')).toHaveLength(7);
    expect(page.querySelector('.word-list .found')?.textContent).toContain('LICORNE');

    round.set({ id: 'two' });
    harness.detectChanges();
    expect(page.querySelectorAll('.tile.claimed')).toHaveLength(0);
    round.set({ id: 'one' });
    harness.detectChanges();
    expect(page.querySelectorAll('.tile.claimed')).toHaveLength(7);
  });

  it('trouve les dix mots de la référence et soumet leur extraction au dossier junior', async () => {
    const { harness, page, follow } = await openPuzzle();
    for (const path of routesFromReference) follow(path);

    expect(page.querySelectorAll('.word-list .found')).toHaveLength(10);
    expect(page.querySelectorAll('.tile.claimed')).toHaveLength(56);
    expect(
      [...page.querySelectorAll('.tile:not(.claimed)')]
        .map((cell) => cell.textContent?.trim())
        .join(''),
    ).toBe('CORNICHE');
    expect(page.querySelectorAll('.tile.remaining')).toHaveLength(0);
    expect(page.querySelector('.extraction')).toBeNull();

    const filter = page.querySelector<HTMLSelectElement>('.word-filter select')!;
    filter.value = 'LICORNE';
    filter.dispatchEvent(new Event('change', { bubbles: true }));
    harness.detectChanges();
    expect(page.querySelectorAll('.tile.claimed:not(.dimmed)')).toHaveLength(7);

    const dialog = page.querySelector('dialog')!;
    Object.defineProperty(dialog, 'showModal', {
      value: () => {
        dialog.open = true;
      },
    });
    submit.mockResolvedValue(true);
    const field = page.querySelector<HTMLInputElement>('#answer-junior-cavalier-fou')!;
    field.value = 'CORNICHE';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await harness.fixture.whenStable();
    field.form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();
    expect(submit).toHaveBeenCalledExactlyOnceWith(JUNIOR_CAVALIER_FOU_ID, 'CORNICHE');
    expect(dialog.open).toBe(true);
  });
});
