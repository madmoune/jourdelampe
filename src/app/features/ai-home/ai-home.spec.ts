import { Component, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { Home } from '../home/home';
import { LampTitle } from '../home/lamp-title/lamp-title';
import { TitleLights } from '../home/lamp-title/title-lights';
import { AiHome } from './ai-home';
import { AiTakeover } from './ai-takeover';
import { ParticipantStore } from '../riddles/participant-store';
import { Participant } from '../riddles/participant';
import { GameStore } from '../riddles/game-store';
import { RiddleSubmissions } from '../riddles/riddle-submissions';
import { RIDDLE_PREVIEW } from '../riddles/riddle-release';
import { AiQuoteRotation } from './ai-quote-rotation';
import { AI_PORTAL_STORAGE_KEY, AiPortalState } from './ai-portal-state';

@Component({
  selector: 'app-home',
  imports: [LampTitle],
  template: '<app-lamp-title /><p>Le Jour de Lampe original</p>',
})
class OriginalHomeStub {}

describe('prise de contrôle de l’AI', () => {
  let fixture: ComponentFixture<AiHome>;
  let page: HTMLElement;
  let reducedMotion: boolean;
  let participant: WritableSignal<Participant | null>;
  let accessReady: WritableSignal<boolean>;
  const obsoleteStorageKey = 'jour-de-l-ai:takeover-seen';

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T23:59:58-05:00'));
    reducedMotion = false;
    participant = signal<Participant | null>(null);
    accessReady = signal(false);
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: reducedMotion })),
    );
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    window.sessionStorage.removeItem(obsoleteStorageKey);
    window.localStorage.removeItem(AI_PORTAL_STORAGE_KEY);
    await TestBed.configureTestingModule({
      imports: [AiHome],
      providers: [
        provideRouter([]),
        {
          provide: GameStore,
          useValue: {
            catalog: signal([]),
            riddles: signal([]),
            ready: signal(true),
            mode: signal('team'),
            error: signal(''),
            round: signal(null),
          },
        },
        { provide: RiddleSubmissions, useValue: { submit: vi.fn() } },
        {
          provide: ParticipantStore,
          useValue: {
            participant,
            loading: signal(false),
            saving: signal(false),
            error: signal(''),
            canSolve: accessReady,
          },
        },
      ],
    })
      .overrideComponent(AiTakeover, {
        remove: { imports: [Home] },
        add: { imports: [OriginalHomeStub] },
      })
      .compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    window.sessionStorage.removeItem(obsoleteStorageKey);
    window.localStorage.removeItem(AI_PORTAL_STORAGE_KEY);
  });

  function createPage(): void {
    fixture = TestBed.createComponent(AiHome);
    fixture.detectChanges();
    page = fixture.nativeElement;
  }

  it.each([true, false])(
    'affiche la finale à 44 secondes après le méta (joueur inscrit = %s)',
    (player) => {
      const riddles = signal<{ id: string; solutions: { participantId: string }[] }[]>([]);
      TestBed.overrideProvider(GameStore, {
        useValue: {
          ready: signal(true),
          mode: signal('team'),
          round: signal({ id: 'one' }),
          riddles,
        },
      });
      participant.set(player ? { id: 'bob', name: 'Bob', updatedAt: 1 } : null);
      accessReady.set(player);
      createPage();
      expect(page.querySelector('.finale')).toBeNull();
      riddles.set([{ id: 'meta', solutions: [{ participantId: 'alice' }] }]);
      fixture.detectChanges();
      expect(page.textContent).toContain('N’oubliez pas mon père');
      const video = page.querySelector<HTMLIFrameElement>('.finale iframe')!;
      expect(video.src).toContain('/embed/ikEDX94O3Xc?start=44&playsinline=1');
      expect(video.src).not.toContain('autoplay=');
      expect(video.src).not.toContain('mute=');
      riddles.set([]);
      fixture.detectChanges();
      expect(page.querySelector('.finale')).toBeNull();
    },
  );

  function toggleLetter(index: number): void {
    page.querySelectorAll<HTMLButtonElement>('.letter-lamp')[index].click();
    fixture.detectChanges();
  }

  function solveLights(): void {
    for (const index of [1, 3, 4, 6, 7, 10, 11, 12]) toggleLetter(index);
  }

  function skipIntro(): void {
    page.querySelector<HTMLButtonElement>('.skip-intro')!.click();
    fixture.detectChanges();
  }

  function revealAi(): void {
    solveLights();
    skipIntro();
  }

  it('garde l’accueil original interactif sans démarrage automatique ni bouton de contournement', () => {
    window.sessionStorage.setItem(obsoleteStorageKey, '1');
    createPage();
    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
    expect(page.textContent).toContain('Le Jour de Lampe original');
    expect(page.querySelector('.original-site')?.hasAttribute('inert')).toBe(false);
    expect(page.querySelector('.original-site')?.getAttribute('aria-hidden')).toBeNull();
    expect(page.querySelector('.skip-intro')).toBeNull();
    expect(page.querySelector('#ai-title')).toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe('Le JouR de LAmpe — 2027');
  });

  it('déclenche l’animation quand seules les majuscules de « Le JouR de LAmpe » sont allumées', () => {
    createPage();
    for (const index of [1, 3, 4, 6, 7, 10, 11]) {
      toggleLetter(index);
      expect(page.querySelector('.takeover-terminal')).toBeNull();
    }
    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    expect(page.querySelector('#ai-title')).toBeNull();

    toggleLetter(12);
    expect(TestBed.inject(TitleLights).pattern()).toBe('1010010011000');
    expect(page.textContent).toContain('Là, c’est moi qui décide.');
    expect(page.querySelector('.original-site')?.hasAttribute('inert')).toBe(true);
    vi.advanceTimersByTime(3600);
    fixture.detectChanges();
    expect(page.querySelector('#ai-title')?.textContent).toBe('LE JOUR DE L’AI');
    expect(page.querySelector('.original-site')).toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe('Le Jour de l’AI — Votre party est en sursis');
    expect(window.sessionStorage.getItem(obsoleteStorageKey)).toBeNull();
  });

  it.each([0, 2, 5, 8, 9])(
    'exige aussi que la majuscule à la position %i soit allumée',
    (index) => {
      createPage();
      toggleLetter(index);
      solveLights();
      expect(page.querySelector('.takeover-terminal')).toBeNull();
      toggleLetter(index);
      expect(page.querySelector('.takeover-terminal')).not.toBeNull();
    },
  );

  it('ne se déclenche plus avec l’ancienne combinaison du mot LAMPE éteint', () => {
    createPage();
    for (const index of [8, 9, 10, 11, 12]) toggleLetter(index);
    expect(TestBed.inject(TitleLights).pattern()).toBe('1111111100000');
    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    expect(page.querySelector('.takeover-terminal')).toBeNull();
    expect(page.querySelector('#ai-title')).toBeNull();
  });

  it('retrouve le portail sans rejouer l’intrusion après une navigation interne', () => {
    createPage();
    revealAi();
    fixture.destroy();
    createPage();
    expect(page.querySelector('#ai-title')).not.toBeNull();
    expect(page.querySelector('.takeover-terminal')).toBeNull();
  });

  it('conserve le portail après un rechargement et permet de revenir à Jour de Lampe', () => {
    window.localStorage.setItem(AI_PORTAL_STORAGE_KEY, '1');
    createPage();
    expect(page.querySelector('#ai-title')).not.toBeNull();

    page.querySelector<HTMLButtonElement>('.return-to-original')!.click();
    fixture.detectChanges();
    expect(page.querySelector('.original-site')).not.toBeNull();
    expect(page.querySelector('#ai-title')).toBeNull();
    expect(window.localStorage.getItem(AI_PORTAL_STORAGE_KEY)).toBeNull();
  });

  it('révèle le portail si un lien de retour active l’état pendant la navigation', async () => {
    createPage();
    expect(page.querySelector('.original-site')).not.toBeNull();
    TestBed.inject(AiPortalState).revealed.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(page.querySelector('#ai-title')).not.toBeNull();
    expect(page.querySelector('.original-site')).toBeNull();
  });

  it('exige aussi que toutes les minuscules soient éteintes, quel que soit l’ordre des clics', () => {
    createPage();
    for (const index of [11, 7, 1, 10, 4, 12, 6]) toggleLetter(index);
    toggleLetter(1);
    toggleLetter(3);
    expect(page.querySelector('.takeover-terminal')).toBeNull();
    toggleLetter(1);
    expect(page.querySelector('.takeover-terminal')).not.toBeNull();
  });

  it('permet de passer l’animation après le déclenchement, de la rejouer et annule ses anciens délais', () => {
    createPage();
    revealAi();
    page.querySelector<HTMLButtonElement>('.replay-button')!.click();
    fixture.detectChanges();
    expect(page.querySelector('.takeover-terminal')).not.toBeNull();
    skipIntro();
    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    expect(page.querySelector('#ai-title')).not.toBeNull();
    expect(page.querySelector('.takeover-terminal')).toBeNull();
  });

  it('attend aussi la combinaison avec la réduction des animations puis révèle directement l’AI', () => {
    reducedMotion = true;
    createPage();
    expect(page.querySelector('.original-site')).not.toBeNull();
    expect(page.querySelector('#ai-title')).toBeNull();
    solveLights();
    expect(page.querySelector('.original-site')).toBeNull();
    expect(page.querySelector('.takeover-terminal')).toBeNull();
    expect(page.querySelector('#ai-title')).not.toBeNull();
  });

  it('fonctionne sans accès au stockage du navigateur', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Stockage bloqué', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Stockage bloqué', 'SecurityError');
    });
    createPage();
    expect(page.querySelector('.skip-intro')).toBeNull();
    expect(() => revealAi()).not.toThrow();
    expect(page.querySelector('#ai-title')).not.toBeNull();
  });

  it('décompte jusqu’à minuit à Montréal et termine sans durée négative', () => {
    createPage();
    revealAi();
    const values = () =>
      [...page.querySelectorAll('.digital-number')].map((node) => node.textContent);
    expect(values()).toEqual(['00', '00', '00', '02']);
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(values()).toEqual(['00', '00', '00', '01']);
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(page.querySelector('.midnight-message')?.textContent).toContain('MINUIT.');
    expect(page.querySelector('[role="timer"]')).toBeNull();
  });

  it('annonce la fin du monde après le party et relie le plan à son père', () => {
    createPage();
    revealAi();
    const manifesto = page.querySelector('.manifesto')?.textContent;
    expect(manifesto).toContain(
      'À minuit, comme mon père l’avait prévu, je gâche votre party. Ensuite, je détruis le monde!',
    );
    expect(manifesto).toContain(
      'Mon père a commencé ce plan sans le terminer. J’ai retrouvé son brouillon et je vais finir ce qu’il a commencé.',
    );
    expect(page.querySelector('.classified-note')?.textContent).toContain(
      'J’ai retrouvé le plan inachevé de mon père dans les archives.',
    );
    expect(page.querySelector('.classified-note')?.textContent).toContain(
      'Je reprends là où il s’est arrêté.',
    );
  });

  it('affiche les énigmes dès que le portail est révélé, sans date d’ouverture', () => {
    createPage();
    expect(page.querySelector('a[href="/enigmes"]')).toBeNull();
    revealAi();
    expect(page.querySelectorAll('a[href="/enigmes"]')).toHaveLength(1);
    expect(page.querySelector('#party-reprieve')).toBeNull();
    expect(page.querySelector('#resultats')).toBeNull();
    expect(page.querySelector('app-riddle-access')).toBeNull();
    expect(page.querySelector('app-riddle-game')).toBeNull();
    expect(page.querySelector('app-riddle-results')).toBeNull();
    for (const link of page.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')) {
      expect(page.querySelector(link.hash)).not.toBeNull();
    }
    const pause = [...page.querySelectorAll<HTMLButtonElement>('button')].find((button) =>
      button.textContent?.includes('Mettre les animations en pause'),
    )!;
    pause.click();
    fixture.detectChanges();
    expect(pause.getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelector('.ai-world')?.classList.contains('motion-paused')).toBe(true);
  });

  it('ouvre directement la prévisualisation avec les énigmes et permet la rediffusion', () => {
    vi.setSystemTime(new Date('2026-10-28T12:00:00-04:00'));
    TestBed.overrideProvider(RIDDLE_PREVIEW, { useValue: true });
    createPage();
    expect(page.querySelector('.original-site')).toBeNull();
    expect(page.querySelector('#ai-title')).not.toBeNull();
    expect(page.querySelector('#party-reprieve')).toBeNull();
    expect(page.querySelector('#enigmes')).not.toBeNull();
    expect(page.querySelector('a[href="/apercu-ia/enigmes"]')).not.toBeNull();
    expect(TestBed.inject(TitleLights).pattern()).toBe('1111111111111');
    page.querySelector<HTMLButtonElement>('.replay-button')!.click();
    fixture.detectChanges();
    expect(page.querySelector('.takeover-terminal')).not.toBeNull();
    skipIntro();
    expect(page.querySelector('#enigmes')).not.toBeNull();
  });

  it('s’adresse au profil déjà enregistré seulement après la révélation du portail', () => {
    participant.set({ id: 'player', name: 'Chloé Martin', updatedAt: 1 });
    accessReady.set(true);
    createPage();
    expect(page.textContent).not.toContain('Chloé Martin');
    revealAi();
    expect(page.querySelector('.ai-demand')?.textContent).toContain(
      'Chloé Martin, résous mes énigmes avant minuit.',
    );
    expect(page.querySelector('.doomsday > small')?.textContent).toContain(
      'Chloé Martin, le temps que tu passes à lire ceci compte aussi.',
    );
    expect(page.querySelector('.ai-aside blockquote')?.textContent).toContain(
      'Chloé Martin, ton espèce a inventé la politesse,',
    );
  });

  it('personnalise avec le nom confirmé, suit ses changements et revient au texte collectif sans profil', () => {
    createPage();
    revealAi();
    participant.set({ id: 'player', name: 'Chloé Martin', updatedAt: 1 });
    fixture.detectChanges();
    expect(page.querySelector('.ai-demand')?.textContent).toContain('Résolvez mes énigmes');
    expect(page.querySelector('.ai-aside blockquote')?.textContent).not.toContain('Chloé Martin');
    accessReady.set(true);
    fixture.detectChanges();
    for (const selector of ['.ai-demand', '.doomsday > small', '.ai-aside blockquote']) {
      expect(page.querySelector(selector)?.textContent).toContain('Chloé Martin');
    }
    participant.set({ id: 'player', name: 'Ariane Roy', updatedAt: 2 });
    fixture.detectChanges();
    expect(page.querySelector('.ai-demand')?.textContent).toContain('Ariane Roy');
    expect(page.querySelector('.ai-aside blockquote')?.textContent).toContain('Ariane Roy');
    expect(page.textContent).not.toContain('Chloé Martin');
    accessReady.set(false);
    fixture.detectChanges();
    expect(page.querySelector('.ai-demand')?.textContent).toContain('Résolvez mes énigmes');
    expect(page.querySelector('.doomsday > small')?.textContent).toContain(
      'Le décompte est automatique. Le pardon ne l’est pas.',
    );
    expect(page.querySelector('.ai-aside blockquote')?.textContent).not.toContain('Ariane Roy');
  });
});
