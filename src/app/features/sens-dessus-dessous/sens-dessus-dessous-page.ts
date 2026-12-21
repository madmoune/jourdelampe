import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { normalizeAnswer } from '../riddles/game.model';
import { RiddlePage } from '../riddles/riddle-page';
import { SENS_DESSUS_DESSOUS_ID } from '../riddles/riddle-pages';

interface ActorRow {
  readonly scrambled: string;
  readonly answer: string;
  readonly films: readonly string[];
}

const ACTOR_ROWS: readonly ActorRow[] = [
  {
    scrambled: 'MY RICE JAR',
    answer: 'Jim Carrey',
    films: ['The Fun Man', 'With Irene and Jane', 'On the Majestic Moon: Me, Myself & Dick'],
  },
  {
    scrambled: 'CAN I DRAG YA',
    answer: 'Andy Garcia',
    films: [
      'The Sandoval Story: Love or Country',
      'When a Man Loves Arturo',
      'Open Road for a Woman',
    ],
  },
  {
    scrambled: 'MERMAN OF ANGER',
    answer: 'Morgan Freeman',
    films: [
      'Street of Belle Isle',
      'Edison: Smart Betty',
      'Vanquish the Bucket List',
      'Even an Unfinished Life',
      'Nurse: The Magic Money',
    ],
  },
  {
    scrambled: 'A PERIODICAL DONOR',
    answer: 'Leonardo DiCaprio',
    films: [
      'Total Blood Diamond',
      "Hollywood: What's in the Mask?",
      'Revolutionary Man of the Beach',
      'Eating the Iron Grape',
      'Eclipse: Once Upon a Time, Body Lies in Gilbert Road',
    ],
  },
  {
    scrambled: 'BIG MELONS',
    answer: 'Mel Gibson',
    films: [
      'On the Line of Darkness',
      'Nature Without a Face',
      'Edge of the Patriot: The Force Man',
    ],
  },
  {
    scrambled: 'BESTIAL JUROR',
    answer: 'Julia Roberts',
    films: [
      'Fireflies Behind Brockovich',
      'I Love the Garden',
      "Valentine's Day in Trouble",
      'Erin: Leave the World',
    ],
  },
  {
    scrambled: 'A SEVERE NUKE',
    answer: 'Keanu Reeves',
    films: [
      'Feeling My November',
      'Own the Private Lake House',
      'Um... Sweet Minnesota',
      'Replacements: The Idaho Generation',
    ],
  },
];

@Component({
  selector: 'app-sens-dessus-dessous-page',
  imports: [RiddlePage],
  templateUrl: './sens-dessus-dessous-page.html',
  styleUrl: './sens-dessus-dessous-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SensDessusDessousPage {
  protected readonly riddleId = SENS_DESSUS_DESSOUS_ID;
  protected readonly actorRows = ACTOR_ROWS;
  protected readonly actorDrafts = signal<readonly string[]>(
    Array.from({ length: ACTOR_ROWS.length }, () => ''),
  );
  protected readonly correctActors = computed(() => {
    const drafts = this.actorDrafts();
    return ACTOR_ROWS.map(
      (row, index) => normalizeAnswer(drafts[index] ?? '') === normalizeAnswer(row.answer),
    );
  });
  protected readonly allActorsCorrect = computed(() => this.correctActors().every(Boolean));

  protected updateActor(index: number, value: string): void {
    if (!Number.isInteger(index) || index < 0 || index >= ACTOR_ROWS.length) return;
    this.actorDrafts.update((drafts) => {
      const next = [...drafts];
      next[index] = value;
      return next;
    });
  }
}
