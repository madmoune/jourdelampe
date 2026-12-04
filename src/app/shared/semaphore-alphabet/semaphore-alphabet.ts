import { ChangeDetectionStrategy, Component } from '@angular/core';

type SemaphorePosition = 'up' | 'high' | 'out' | 'low' | 'down' | 'across-high' | 'across-low';
type SemaphoreSide = 'left' | 'right';

interface SemaphoreSignal {
  readonly letter: string;
  readonly left: SemaphorePosition;
  readonly right: SemaphorePosition;
}

const POSITION_NAMES: Record<SemaphorePosition, string> = {
  up: 'haut',
  high: 'haut extérieur',
  out: 'horizontal extérieur',
  low: 'bas extérieur',
  down: 'bas',
  'across-high': 'haut intérieur',
  'across-low': 'bas intérieur',
};

const ARM_ANGLES: Record<SemaphoreSide, Record<SemaphorePosition, number>> = {
  left: {
    up: -90,
    high: -135,
    out: 180,
    low: 135,
    down: 90,
    'across-high': -45,
    'across-low': 45,
  },
  right: {
    up: -90,
    high: -45,
    out: 0,
    low: 45,
    down: 90,
    'across-high': -135,
    'across-low': 135,
  },
};

const signal = (
  letter: string,
  left: SemaphorePosition,
  right: SemaphorePosition,
): SemaphoreSignal => ({ letter, left, right });

export const SEMAPHORE_SIGNALS: readonly SemaphoreSignal[] = [
  signal('A', 'down', 'low'),
  signal('B', 'down', 'out'),
  signal('C', 'down', 'high'),
  signal('D', 'down', 'up'),
  signal('E', 'high', 'down'),
  signal('F', 'out', 'down'),
  signal('G', 'low', 'down'),
  signal('H', 'across-low', 'out'),
  signal('I', 'across-low', 'high'),
  signal('J', 'out', 'up'),
  signal('K', 'up', 'low'),
  signal('L', 'high', 'low'),
  signal('M', 'out', 'low'),
  signal('N', 'low', 'low'),
  signal('O', 'across-high', 'out'),
  signal('P', 'up', 'out'),
  signal('Q', 'high', 'out'),
  signal('R', 'out', 'out'),
  signal('S', 'low', 'out'),
  signal('T', 'up', 'high'),
  signal('U', 'high', 'high'),
  signal('V', 'low', 'up'),
  signal('W', 'out', 'across-high'),
  signal('X', 'low', 'across-high'),
  signal('Y', 'out', 'high'),
  signal('Z', 'out', 'across-low'),
];

@Component({
  selector: 'app-semaphore-alphabet',
  templateUrl: './semaphore-alphabet.html',
  styleUrl: './semaphore-alphabet.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SemaphoreAlphabet {
  protected readonly signals = SEMAPHORE_SIGNALS;

  protected armAngle(position: SemaphorePosition, side: SemaphoreSide): string {
    return `rotate(${ARM_ANGLES[side][position]}deg)`;
  }

  protected signalLabel(signalToRead: SemaphoreSignal): string {
    return `${signalToRead.letter}. Bras gauche : ${POSITION_NAMES[signalToRead.left]}. Bras droit : ${POSITION_NAMES[signalToRead.right]}.`;
  }
}
