import { TestBed } from '@angular/core/testing';
import { JUNIOR_CAVALIER_FOU_ID } from './riddle-pages';
import { RiddleRelease } from './riddle-release';

describe('déblocage manuel des énigmes', () => {
  it('ignore l’ordre et ne déverrouille une énigme que sur décision de la gestion', () => {
    const release = TestBed.inject(RiddleRelease);

    expect(release.isUnlocked({ manualUnlocked: false })).toBe(false);
    expect(release.isUnlocked({ manualUnlocked: true })).toBe(true);
    expect(release.isUnlocked({ manualUnlocked: false })).toBe(false);
  });

  it('laisse les énigmes juniors ouvertes par défaut, mais respecte un blocage manuel', () => {
    const release = TestBed.inject(RiddleRelease);

    expect(release.isUnlocked({}, JUNIOR_CAVALIER_FOU_ID)).toBe(true);
    expect(release.isUnlocked({ manualUnlocked: true }, JUNIOR_CAVALIER_FOU_ID)).toBe(true);
    expect(release.isUnlocked({ manualUnlocked: false }, JUNIOR_CAVALIER_FOU_ID)).toBe(false);
  });
});
