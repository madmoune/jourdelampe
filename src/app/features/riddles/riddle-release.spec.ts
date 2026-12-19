import { TestBed } from '@angular/core/testing';
import { RiddleRelease, RIDDLE_OPEN_EARLY } from './riddle-release';

describe('déblocage progressif des énigmes', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('ouvre les énigmes deux heures à la fois dans l’ordre du catalogue', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T16:59:59-05:00'));
    TestBed.configureTestingModule({
      providers: [{ provide: RIDDLE_OPEN_EARLY, useValue: false }],
    });
    const release = TestBed.inject(RiddleRelease);
    expect(release.isUnlocked({ order: 0 }, false)).toBe(false);

    vi.setSystemTime(new Date('2026-12-31T17:00:00-05:00'));
    vi.advanceTimersByTime(1000);
    expect(release.isUnlocked({ order: 0 }, false)).toBe(true);
    expect(release.isUnlocked({ order: 1 }, false)).toBe(false);

    vi.setSystemTime(new Date('2026-12-31T19:00:00-05:00'));
    vi.advanceTimersByTime(1000);
    expect(release.isUnlocked({ order: 1 }, false)).toBe(true);
  });

  it('utilise le bouton de gestion quand le mode manuel est actif', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: RIDDLE_OPEN_EARLY, useValue: false }],
    });
    const release = TestBed.inject(RiddleRelease);
    expect(release.isUnlocked({ order: 7, manualUnlocked: false }, true)).toBe(false);
    expect(release.isUnlocked({ order: 7, manualUnlocked: true }, true)).toBe(true);
    expect(release.isUnlocked({ order: 7, manualUnlocked: false }, true, true)).toBe(false);
    expect(release.isUnlocked({ order: 7, manualUnlocked: true }, true, true)).toBe(true);
  });
});
