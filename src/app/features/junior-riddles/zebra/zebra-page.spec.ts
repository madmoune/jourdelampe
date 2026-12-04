import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../app.routes';
import { GameStore } from '../../riddles/game-store';
import { ParticipantStore } from '../../riddles/participant-store';
import { RiddleAttempts } from '../../riddles/riddle-attempts';
import { JUNIOR_ZEBRA_ID, ZEBRA_ID } from '../../riddles/riddle-pages';
import { RiddleSubmissions } from '../../riddles/riddle-submissions';
import { JuniorZebraPage } from './zebra-page';
import {
  type CategoryId,
  cellKey,
  gridVerdict,
  ZEBRA_BLOCKS,
  ZEBRA_CATEGORIES,
} from './zebra.model';

const path = '/apercu-ia/enigmes-juniors/zebra-en-sauce';
const storageKey = 'jdl-junior-zebra-v2:alice';
const previousKey = 'jdl-junior-zebra-v1:alice:one';
const diners = [0, 1, 2, 3];
const solution = {
  name: diners,
  food: [2, 3, 0, 1],
  dish: [3, 1, 0, 2],
  drink: [3, 1, 2, 0],
};

function markAssociations(owners: Record<CategoryId, readonly number[]>): Record<string, 'yes'> {
  const marks: Record<string, 'yes'> = {};
  for (const block of ZEBRA_BLOCKS) {
    for (const [row, diner] of owners[block.row].entries()) {
      marks[cellKey(block, row, owners[block.column].indexOf(diner))] = 'yes';
    }
  }
  return marks;
}

function permutations(values: readonly number[]): number[][] {
  if (!values.length) return [[]];
  return values.flatMap((value) =>
    permutations(values.filter((other) => other !== value)).map((rest) => [value, ...rest]),
  );
}

describe('Zebra en sauce', () => {
  it('admet une seule solution parmi toutes les répartitions possibles', () => {
    const choices = permutations(diners);
    const matches = [];
    for (const food of choices) {
      for (const dish of choices) {
        for (const drink of choices) {
          const marks = markAssociations({ name: diners, food, dish, drink });
          if (gridVerdict(marks) === 'correct') matches.push({ name: diners, food, dish, drink });
        }
      }
    }
    expect(matches).toEqual([solution]);
  });

  it('rejette les associations qui se contredisent entre les blocs', () => {
    const marks = markAssociations(solution);
    const block = ZEBRA_BLOCKS.find(({ row, column }) => row === 'drink' && column === 'dish')!;
    delete marks[cellKey(block, 0, 0)];
    delete marks[cellKey(block, 1, 1)];
    marks[cellKey(block, 0, 1)] = 'yes';
    marks[cellKey(block, 1, 0)] = 'yes';
    expect(gridVerdict(marks)).toBe('incorrect');
  });

  afterEach(() => {
    localStorage.removeItem(`${storageKey}:one`);
    localStorage.removeItem(`${storageKey}:two`);
    localStorage.removeItem(previousKey);
    localStorage.removeItem('jdl-riddle-answer-v1:junior-zebra:alice:one');
  });

  it('garde une lettre par case et extrait CORDONNIER dans l’ordre affiché', async () => {
    const round = signal({ id: 'one' });
    const submit = vi.fn().mockResolvedValue(true);
    localStorage.setItem(previousKey, JSON.stringify(markAssociations(solution)));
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
            riddles: signal([
              { id: ZEBRA_ID, solutions: [{ participantId: 'alice' }] },
              { id: JUNIOR_ZEBRA_ID, solutions: [] },
            ]),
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
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(path, JuniorZebraPage);
    const page = harness.routeNativeElement!;
    const letters = () =>
      [...page.querySelectorAll('.cell.yes .cell-letter')].map((cell) => cell.textContent).join('');
    const cells = [...page.querySelectorAll<HTMLButtonElement>('.cell button')];
    expect(page.querySelector('h1')?.textContent).toBe('Zebra en sauce');
    const tables = page.querySelectorAll<HTMLTableElement>('table');
    expect(tables).toHaveLength(1);
    expect([...tables[0].tBodies].map((group) => group.querySelectorAll('.cell').length)).toEqual([
      48, 32, 16,
    ]);
    expect(cells).toHaveLength(96);
    expect(cells.every((cell) => /^[A-Z]$/u.test(cell.textContent.trim()))).toBe(true);
    expect(letters()).toBe('');

    const [first, second] = cells;
    const firstLetter = first.querySelector('.cell-letter')!.textContent;
    const secondLetter = second.querySelector('.cell-letter')!.textContent;
    first.click();
    harness.detectChanges();
    expect(first.getAttribute('aria-pressed')).toBe('true');
    expect(first.querySelector('.cell-letter')?.textContent).toBe(firstLetter);
    expect(second.disabled).toBe(true);
    expect(second.querySelector('.cell-letter')).toBeNull();
    expect(second.getAttribute('aria-label')).not.toContain(', lettre');
    first.click();
    harness.detectChanges();
    expect(first.getAttribute('aria-label')).toContain('barrée');
    expect(first.getAttribute('aria-label')).not.toContain(', lettre');
    expect(first.querySelector('.cell-letter')).toBeNull();
    expect(first.querySelector('.cell-mark')?.textContent).toBe('×');
    expect(second.disabled).toBe(false);
    expect(second.querySelector('.cell-letter')?.textContent).toBe(secondLetter);
    first.click();
    harness.detectChanges();
    expect(first.getAttribute('aria-label')).toContain('à déterminer');
    expect(first.querySelector('.cell-letter')!.textContent).toBe(firstLetter);

    for (const block of ZEBRA_BLOCKS) {
      for (const [row, diner] of solution[block.row].entries()) {
        const rowValue = ZEBRA_CATEGORIES[block.row].values[row];
        const columnValue =
          ZEBRA_CATEGORIES[block.column].values[solution[block.column].indexOf(diner)];
        cells
          .find((cell) => cell.ariaLabel?.startsWith(`${rowValue} et ${columnValue}, lettre `))!
          .click();
      }
    }
    harness.detectChanges();
    expect(page.querySelector('.grid-success')?.textContent.trim()).toBe('Grille validée');
    expect(letters()).toBe('LEMOTSECRETESTCORDONNIER');

    round.set({ id: 'two' });
    harness.detectChanges();
    expect(letters()).toBe('');
    round.set({ id: 'one' });
    harness.detectChanges();
    expect(letters()).toBe('LEMOTSECRETESTCORDONNIER');

    const dialog = page.querySelector('dialog')!;
    Object.defineProperty(dialog, 'showModal', { value: () => (dialog.open = true) });
    const input = page.querySelector<HTMLInputElement>('#answer-junior-zebra')!;
    input.value = 'CORDONNIER';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await harness.fixture.whenStable();
    input.form!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();

    expect(submit).toHaveBeenCalledExactlyOnceWith(JUNIOR_ZEBRA_ID, 'CORDONNIER');
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('La cantine a retrouvé son mot secret');
  });
});
