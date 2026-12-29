import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GameStore } from './game-store';
import { TeamProgress } from './team-progress';
import {
  JUNIOR_CAVALIER_FOU_ID,
  JUNIOR_META_ID,
  JUNIOR_PIGPEN_ID,
  JUNIOR_SUDOKU_ID,
  JUNIOR_ZEBRA_ID,
  ZEBRA_ID,
} from './riddle-pages';
import { RIDDLE_PREVIEW } from './riddle-release';

describe('résumé de l’avancement de l’équipe', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date('2026-12-31T23:59:58.500-05:00'));
  });
  afterEach(() => vi.useRealTimers());

  it.each([false, true])(
    'annonce la défaite à minuit sauf en cas de victoire (méta résolu = %s)',
    (won) => {
      const riddles = signal<
        { id: string; solutions: { participantId: string; solvedAt: number }[] }[]
      >([]);
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          {
            provide: GameStore,
            useValue: {
              ready: signal(true),
              error: signal(''),
              mode: signal('team'),
              teamMetaUnlocked: signal(true),
              riddles,
            },
          },
        ],
      });
      const fixture = TestBed.createComponent(TeamProgress);
      const page = fixture.nativeElement as HTMLElement;
      fixture.detectChanges();
      expect(page.querySelector('[role="timer"]')?.textContent).toContain('00:00:02');
      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
      expect(page.querySelector('[role="timer"]')?.textContent).toContain('00:00:01');
      if (won)
        riddles.set([
          { id: 'meta', solutions: [{ participantId: 'alice', solvedAt: Date.now() }] },
        ]);
      fixture.detectChanges();
      vi.advanceTimersByTime(1000);
      fixture.detectChanges();
      expect(page.querySelector('[role="timer"]')).toBeNull();
      expect(page.textContent?.includes('l’équipe a perdu')).toBe(!won);
    },
  );

  it('affiche une énigme manuellement débloquée avant l’ouverture horaire', () => {
    vi.setSystemTime(new Date('2026-12-31T16:00:00-05:00'));
    const riddles = signal([
      {
        id: ZEBRA_ID,
        title: 'Titre Firebase différent',
        prompt: '',
        order: 0,
        manualUnlocked: true,
        solutions: [],
      },
    ]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: RIDDLE_PREVIEW, useValue: false },
        {
          provide: GameStore,
          useValue: {
            ready: signal(true),
            error: signal(''),
            mode: signal('team'),
            manualUnlock: signal(true),
            teamMetaUnlocked: signal(false),
            riddles,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(TeamProgress);
    fixture.detectChanges();
    const card = fixture.nativeElement.querySelector('.progress-card') as HTMLElement;
    expect(card.querySelector('h2')?.textContent).toBe('Zebra Pretzel');
    expect(card.textContent).toContain('Débloquée');
    expect(card.classList.contains('locked')).toBe(false);
  });

  it.each([false, true])(
    'actualise le verrou sans masquer les réussites (aperçu = %s)',
    async (preview) => {
      const mode = signal<'team' | 'individual'>('team');
      const metaUnlocked = signal(false);
      const riddles = signal([
        {
          id: ZEBRA_ID,
          title: 'Zebra Pretzel',
          prompt: 'Réponse privée à ne pas afficher',
          order: 0,
          solutions: [
            {
              participantId: 'alice',
              participantName: 'Alice',
              riddleId: ZEBRA_ID,
              riddleTitle: 'Zebra Pretzel',
              roundId: 'one',
              solvedAt: Date.parse('2026-12-31T18:00:00-05:00'),
            },
          ],
        },
        {
          id: 'meta',
          title: 'Hommage à mon père (méta)',
          prompt: 'Réponse méta privée',
          order: 8,
          solutions: [],
        },
      ]);
      TestBed.configureTestingModule({
        imports: [TeamProgress],
        providers: [
          provideRouter([]),
          { provide: RIDDLE_PREVIEW, useValue: preview },
          {
            provide: GameStore,
            useValue: {
              error: signal(''),
              ready: signal(true),
              manualUnlock: signal(true),
              mode,
              riddles,
              teamMetaUnlocked: metaUnlocked,
            },
          },
        ],
      });
      const fixture = TestBed.createComponent(TeamProgress);
      await fixture.whenStable();
      const page = fixture.nativeElement as HTMLElement;

      expect(page.querySelector('h1')?.textContent).toContain('Avancement de l’équipe');
      expect(page.querySelectorAll('[data-track="adult"] .progress-card')).toHaveLength(9);
      expect(page.querySelectorAll('[data-track="junior"] .progress-card')).toHaveLength(5);
      const card = page.querySelector('.progress-card')!;
      expect(card.textContent).toContain('Bloquée');
      expect(card.textContent).toContain('✓ Résolue');
      for (const manualUnlocked of [true, false]) {
        riddles.update((items) => items.map((item) => ({ ...item, manualUnlocked })));
        fixture.detectChanges();
        expect(card.textContent).toContain(manualUnlocked ? 'Débloquée' : 'Bloquée');
        expect(card.classList.contains('locked')).toBe(!manualUnlocked);
      }
      expect(page.querySelector('.progress-card')?.textContent).toContain('Alice');
      expect(page.querySelector('.progress-card time')?.textContent).toContain('18:00:00');
      expect(page.querySelector('.progress-card.meta')?.textContent).toContain('Verrouillé');
      expect(page.textContent).not.toContain('Réponse privée à ne pas afficher');
      expect(page.textContent).not.toContain('Réponse méta privée');
      const comment = page.querySelector('aside p')!;
      const initial = comment.textContent;
      page.querySelector<HTMLButtonElement>('[aria-label="Réplique suivante"]')!.click();
      fixture.detectChanges();
      expect(comment.textContent).not.toBe(initial);
      metaUnlocked.set(true);
      fixture.detectChanges();
      expect(comment.textContent).toContain('dernière énigme');

      mode.set('individual');
      fixture.detectChanges();
      expect(page.textContent).toContain('Mode individuel actif');
      expect(page.querySelector('.progress-list')).toBeNull();
    },
  );

  it('affiche la progression junior dans une section séparée', async () => {
    const juniorSolvedAt = Date.parse('2026-12-31T17:30:00-05:00');
    const riddles = signal([
      {
        id: JUNIOR_CAVALIER_FOU_ID,
        title: 'Le cavalier fou',
        prompt: '',
        order: 0,
        manualUnlocked: true,
        solutions: [
          {
            participantId: 'child',
            participantName: 'Léo',
            riddleId: JUNIOR_CAVALIER_FOU_ID,
            riddleTitle: 'Le cavalier fou',
            roundId: 'one',
            solvedAt: juniorSolvedAt,
          },
        ],
      },
      {
        id: JUNIOR_PIGPEN_ID,
        title: 'C’est nono',
        prompt: '',
        order: 1,
        manualUnlocked: true,
        solutions: [],
      },
      {
        id: JUNIOR_SUDOKU_ID,
        title: 'Sudoquoi?',
        prompt: '',
        order: 2,
        manualUnlocked: true,
        solutions: [],
      },
      {
        id: JUNIOR_ZEBRA_ID,
        title: 'Zebra en sauce',
        prompt: '',
        order: 3,
        manualUnlocked: true,
        solutions: [],
      },
      {
        id: JUNIOR_META_ID,
        title: 'Méta à l’aneth',
        prompt: '',
        order: 4,
        solutions: [],
      },
    ]);
    TestBed.configureTestingModule({
      imports: [TeamProgress],
      providers: [
        provideRouter([]),
        { provide: RIDDLE_PREVIEW, useValue: false },
        {
          provide: GameStore,
          useValue: {
            error: signal(''),
            ready: signal(true),
            mode: signal('team'),
            riddles,
            teamMetaUnlocked: signal(false),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(TeamProgress);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const juniorSection = page.querySelector('[data-track="junior"]')?.parentElement;

    expect(juniorSection?.querySelector('h2')?.textContent).toBe('Parcours junior');
    expect(page.querySelector('.junior-summary')?.textContent).toContain('1 / 4');
    expect(juniorSection?.textContent).toContain('Léo');
    expect(juniorSection?.textContent).toContain('17:30:00');
    expect(juniorSection?.querySelector('.progress-card.meta')?.textContent).toContain(
      'Verrouillé',
    );
    expect(page.querySelector('[data-track="adult"]')).not.toBeNull();
  });
});
