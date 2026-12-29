import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AiPortalState } from './features/ai-home/ai-portal-state';
import { JUNIOR_RIDDLE_PAGES } from './features/junior-riddles/junior-riddle-pages';
import { GameStore } from './features/riddles/game-store';
import {
  JUNIOR_CAVALIER_FOU_ID,
  JUNIOR_META_ID,
  META_ID,
  RIDDLE_PAGES,
  ZEBRA_ID,
} from './features/riddles/riddle-pages';
import { ParticipantStore } from './features/riddles/participant-store';
import { RIDDLE_PREVIEW } from './features/riddles/riddle-release';

@Component({ template: '<p>{{ preview ? "Aperçu" : "Public" }}</p>' })
class RouteProbe {
  readonly preview = inject(RIDDLE_PREVIEW);
  readonly portal = inject(AiPortalState);
}

const puzzlePaths = [
  '/enigmes',
  '/enigmes-juniors',
  '/enigmes/zebra-pretzel',
  '/enigmes/la-fourchette',
  '/enigmes/le-debut-de-la-fin',
  '/enigmes/la-porcherie',
  '/enigmes/sudoquoi',
  '/enigmes/crossword-demineur',
  '/enigmes/arcade',
  '/enigmes/sens-dessus-dessous',
  '/enigmes/hommage-a-mon-pere',
  '/enigmes-juniors/le-cavalier-fou',
  '/enigmes-juniors/la-porcherie',
  '/enigmes-juniors/sudoquoi',
  '/enigmes-juniors/zebra-en-sauce',
  '/enigmes-juniors/hommage-a-mon-pere',
];

function probeRoutes(config: Routes): Routes {
  return config.map((route) =>
    route.redirectTo !== undefined
      ? route
      : route.children
        ? { ...route, children: probeRoutes(route.children) }
        : { ...route, loadComponent: async () => RouteProbe },
  );
}

describe('ouverture publique et liens de prévisualisation', () => {
  beforeEach(() => {
    const catalog = [...Object.entries(RIDDLE_PAGES), ...Object.entries(JUNIOR_RIDDLE_PAGES)].map(
      ([id, page]) => ({
        id,
        title: page.title,
        prompt: '',
        order: 0,
        ...(id === META_ID || id === JUNIOR_META_ID ? {} : { manualUnlocked: true }),
      }),
    );
    const riddles = catalog.map((riddle) => ({
      ...riddle,
      solutions:
        riddle.id === META_ID || riddle.id === JUNIOR_META_ID
          ? []
          : [{ participantId: 'alice', participantName: 'Alice', riddleId: riddle.id }],
    }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter(probeRoutes(routes)),
        {
          provide: GameStore,
          useValue: {
            ready: signal(true),
            error: signal(''),
            catalog: signal(catalog),
            riddles: signal(riddles),
            mode: signal('team'),
            round: signal({ id: 'one', resetAt: 0 }),
          },
        },
        {
          provide: ParticipantStore,
          useValue: { participant: signal(null), canSolve: signal(false) },
        },
      ],
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it.each(puzzlePaths)('ouvre le lien public %s sans attendre une heure fixe', async (path) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(path, RouteProbe);
    expect(TestBed.inject(Router).url).toBe(path);
  });

  it.each(['/avancement-equipe', '/apercu-ia/avancement-equipe'])(
    'ouvre le résumé d’équipe avant l’ouverture des énigmes: %s',
    async (path) => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(path, RouteProbe);
      expect(TestBed.inject(Router).url).toBe(path);
    },
  );

  it('redirige une énigme verrouillée vers la sélection', async () => {
    TestBed.overrideProvider(GameStore, {
      useValue: {
        ready: signal(true),
        error: signal(''),
        catalog: signal([
          { id: ZEBRA_ID, title: 'Zebra', prompt: '', order: 0, manualUnlocked: false },
        ]),
        riddles: signal([]),
        mode: signal('team'),
      },
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/enigmes/zebra-pretzel', RouteProbe);
    expect(TestBed.inject(Router).url).toBe('/enigmes');
  });

  it('redirige une énigme junior bloquée vers la sélection junior', async () => {
    TestBed.overrideProvider(GameStore, {
      useValue: {
        ready: signal(true),
        error: signal(''),
        catalog: signal([
          {
            id: JUNIOR_CAVALIER_FOU_ID,
            title: 'Le cavalier fou',
            prompt: '',
            order: 0,
            manualUnlocked: false,
          },
        ]),
        riddles: signal([]),
        mode: signal('team'),
      },
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/enigmes-juniors/le-cavalier-fou', RouteProbe);
    expect(TestBed.inject(Router).url).toBe('/enigmes-juniors');
  });

  it('respecte aussi le blocage manuel dans l’aperçu IA', async () => {
    TestBed.overrideProvider(GameStore, {
      useValue: {
        ready: signal(true),
        error: signal(''),
        catalog: signal([
          { id: ZEBRA_ID, title: 'Zebra', prompt: '', order: 0, manualUnlocked: false },
        ]),
        riddles: signal([]),
        mode: signal('team'),
      },
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/apercu-ia/enigmes/zebra-pretzel', RouteProbe);
    expect(TestBed.inject(Router).url).toBe('/apercu-ia/enigmes');
  });

  it('garde l’aperçu dans ses propres routes sans ouvrir le portail public', async () => {
    const harness = await RouterTestingHarness.create();
    const preview = await harness.navigateByUrl('/apercu-ia', RouteProbe);
    expect(preview.preview).toBe(true);
    preview.portal.revealed.set(true);
    for (const path of puzzlePaths) {
      const puzzle = await harness.navigateByUrl(`/apercu-ia${path}`, RouteProbe);
      expect(TestBed.inject(Router).url).toBe(`/apercu-ia${path}`);
      expect(puzzle.preview).toBe(true);
      expect(puzzle.portal).toBe(preview.portal);
    }
    const home = await harness.navigateByUrl('/apercu-ia#enigmes', RouteProbe);
    expect(home.preview).toBe(true);
    const publicHome = await harness.navigateByUrl('/', RouteProbe);
    expect(publicHome.preview).toBe(false);
    expect(publicHome.portal.revealed()).toBe(false);
  });

  it.each(['/cheatsheet', '/cheetsheet'])('ouvre la fiche de référence avec %s', async (path) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(path, RouteProbe);
    expect(TestBed.inject(Router).url).toBe('/cheatsheet');
  });

  it('redirige l’ancienne adresse junior vers Le cavalier fou dans le même aperçu', async () => {
    const harness = await RouterTestingHarness.create();
    const preview = await harness.navigateByUrl(
      '/apercu-ia/enigmes-juniors/la-fourchette',
      RouteProbe,
    );
    expect(preview.preview).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/apercu-ia/enigmes-juniors/le-cavalier-fou');
    await harness.navigateByUrl('/enigmes-juniors/la-fourchette', RouteProbe);
    expect(TestBed.inject(Router).url).toBe('/enigmes-juniors/le-cavalier-fou');
  });

  it.each(['crossword-demineur', 'zebra-pretzel'])(
    'redirige l’ancienne adresse junior %s vers Zebra en sauce dans le même aperçu',
    async (slug) => {
      const harness = await RouterTestingHarness.create();
      const preview = await harness.navigateByUrl(`/apercu-ia/enigmes-juniors/${slug}`, RouteProbe);
      expect(preview.preview).toBe(true);
      expect(TestBed.inject(Router).url).toBe('/apercu-ia/enigmes-juniors/zebra-en-sauce');
    },
  );
});
