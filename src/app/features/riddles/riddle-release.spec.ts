import { TestBed } from '@angular/core/testing';
import { RiddleRelease } from './riddle-release';

describe('déblocage manuel des énigmes', () => {
  it('ignore l’ordre et ne déverrouille une énigme que sur décision de la gestion', () => {
    const release = TestBed.inject(RiddleRelease);

    expect(release.isUnlocked({ manualUnlocked: false })).toBe(false);
    expect(release.isUnlocked({ manualUnlocked: true })).toBe(true);
    expect(release.isUnlocked({ manualUnlocked: false })).toBe(false);
  });

});
