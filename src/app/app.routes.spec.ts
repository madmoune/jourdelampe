import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AiPortalState } from './features/ai-home/ai-portal-state';
import { RIDDLE_OPEN_EARLY, RIDDLE_PREVIEW } from './features/riddles/riddle-release';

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
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-31T16:59:59-05:00'));
    TestBed.configureTestingModule({ providers: [provideRouter(probeRoutes(routes))] });
  });

  afterEach(() => vi.restoreAllMocks());

  it.each(puzzlePaths)(
    'autorise %s avant la date quand l’accès anticipé est actif',
    async (path) => {
      TestBed.overrideProvider(RIDDLE_OPEN_EARLY, { useValue: true });
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(path, RouteProbe);
      expect(TestBed.inject(Router).url).toBe(path);
    },
  );

  it.each(puzzlePaths)('redirige le lien public %s avant l’ouverture', async (path) => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(path, RouteProbe);
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it.each(['/avancement-equipe', '/apercu-ia/avancement-equipe'])(
    'ouvre le résumé d’équipe avant l’ouverture des énigmes: %s',
    async (path) => {
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl(path, RouteProbe);
      expect(TestBed.inject(Router).url).toBe(path);
    },
  );

  it.each(puzzlePaths)('autorise %s dès 17 h à Montréal, soit 22 h UTC', async (path) => {
    vi.mocked(Date.now).mockReturnValue(Date.parse('2026-12-31T22:00:00Z'));
    const released = await RouterTestingHarness.create();
    await released.navigateByUrl(path, RouteProbe);
    expect(TestBed.inject(Router).url).toBe(path);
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
    expect(TestBed.inject(Router).url).toBe('/');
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
