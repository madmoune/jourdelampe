import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { EVENT } from '../../core/config/event.config';
import { countdownUntil } from '../../core/utils/countdown';
import { QuoteRotation } from '../ai-home/ai-quote-rotation';
import { RouterLink } from '@angular/router';
import { GameTimePipe } from './game-time.pipe';
import { GameStore, MANUAL_SOLVER_ID } from './game-store';
import type { GameRiddle, RiddleSolution } from './game.model';
import { JUNIOR_RIDDLE_IDS, JUNIOR_RIDDLE_PAGES } from '../junior-riddles/junior-riddle-pages';
import {
  isAdultRegularRiddle,
  isJuniorRiddle,
  JUNIOR_META_ID,
  META_ID,
  RIDDLE_LIST_PATH,
  RIDDLE_PAGES,
} from './riddle-pages';
import { RiddleRelease, RIDDLE_PREVIEW, RIDDLE_PREVIEW_PATH } from './riddle-release';

interface RiddlePageDefinition {
  readonly title: string;
}

interface TeamProgressEntry {
  readonly id: string;
  readonly title: string;
  readonly riddle?: GameRiddle;
  readonly junior: boolean;
  readonly meta: boolean;
  readonly solutions: readonly RiddleSolution[];
}

@Component({
  selector: 'app-team-progress',
  imports: [RouterLink, GameTimePipe],
  templateUrl: './team-progress.html',
  styleUrls: ['./riddle-layout.scss', './team-progress.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamProgress extends QuoteRotation {
  private readonly turn = signal(0);
  protected readonly metaSolved = computed(() =>
    this.entries().some((entry) => entry.meta && this.isSolved(entry)),
  );
  protected readonly juniorMetaUnlocked = computed(
    () =>
      this.juniorRegularEntries().length === JUNIOR_RIDDLE_IDS.length &&
      this.juniorRegularEntries().every((entry) => entry.solutions.length > 0),
  );
  protected readonly juniorMetaSolved = computed(() =>
    this.juniorEntries().some((entry) => entry.meta && this.isSolved(entry)),
  );
  private readonly now = signal(Date.now());
  private readonly remaining = computed(() =>
    countdownUntil(EVENT.newYearAt, Math.floor(this.now() / 1000) * 1000),
  );
  protected readonly expired = computed(() => this.remaining().complete);
  protected readonly clock = computed(() => {
    const { days, hours, minutes, seconds } = this.remaining();
    const time = [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
    return days ? `${days} j ${time}` : time;
  });

  constructor() {
    super();
    effect((cleanup) => {
      if (this.metaSolved() || this.expired()) return;
      const timer = setInterval(() => this.now.set(Date.now()), 1000);
      cleanup(() => clearInterval(timer));
    });
  }

  private readonly lines = computed(() => {
    if (this.metaSolved())
      return [
        'Bravo, vous avez sauvé le party. Je vais faire semblant d’avoir eu peur.',
        'J’ai gardé les heures de résolution. Pour quand tout le monde dira « je l’avais ».',
        'Vous avez eu le dernier mot. Profitez-en, ça m’arrive rarement.',
        'J’avais préparé un discours de victoire. Le mien. Quel gaspillage.',
      ];
    if (this.expired())
      return [
        'Bonne année ! Je vous souhaite de finir ce que vous commencez.',
        'Minuit pile. Au moins, quelqu’un ici a respecté son échéance.',
        'J’ai vérifié les règlements. « On l’avait presque » ne compte toujours pas.',
      ];
    if (this.game.teamMetaUnlocked())
      return [
        'Le méta est ouvert. Vous pouvez arrêter de vérifier si le méta est ouvert.',
        'Une dernière énigme. Je vous laisse choisir qui va dire « c’était évident » après.',
        'J’ai débloqué le méta. À votre tour de débloquer.',
        'Huit énigmes résolues et tout le monde regarde la même personne. Bel esprit d’équipe.',
        'Si vous trouvez la réponse avant minuit, je vous laisse même finir votre phrase.',
      ];
    return [
      this.solvedCount()
        ? 'J’ai mis les réussites en vert. Ça vous va bien, vous devriez en porter plus souvent.'
        : 'Le zéro est bien centré. Vous pouvez le remplacer quand vous voulez.',
      'Oui, le tableau se met à jour tout seul. Les énigmes, par contre…',
      'J’adore quand vous dites « on est proches ». C’est tellement libre comme unité de mesure.',
      'Je vois que le comité « relire la question à voix haute » est très actif.',
      'Prenez votre temps. J’ai juste un décompte géant pour décorer.',
      'J’ai prévu de la place pour tous vos noms. Quel optimisme de ma part.',
      'Chaque fois que quelqu’un dit « attends, j’ai une idée », je repars le chrono. Non, je niaise.',
      'Vous avez essayé de lire la consigne jusqu’au bout ou vous gardez ça pour le sprint final ?',
      'Un gros merci à la personne qui tient le bol de chips. Ça libère les autres pour réfléchir.',
      'Vous pouvez vous séparer les énigmes. Je dis ça pour les six qui regardent le même écran.',
      'J’ai demandé à minuit de vous attendre. Il a trouvé ça drôle aussi.',
      'Ça fait plaisir de vous voir vérifier l’heure. Moi aussi, je trouve que ça presse.',
    ];
  });
  protected readonly comment = computed(() => this.lines()[this.turn() % this.lines().length]);

  advance(): void {
    this.turn.update((turn) => turn + 1);
  }

  protected readonly game = inject(GameStore);
  private readonly preview = inject(RIDDLE_PREVIEW);
  private readonly release = inject(RiddleRelease);
  protected readonly homePath = (this.preview ? RIDDLE_PREVIEW_PATH : '') + RIDDLE_LIST_PATH;
  protected readonly entries = computed<readonly TeamProgressEntry[]>(() =>
    this.entriesFor(RIDDLE_PAGES, true),
  );
  protected readonly juniorEntries = computed<readonly TeamProgressEntry[]>(() =>
    this.entriesFor(JUNIOR_RIDDLE_PAGES, false),
  );
  protected readonly regularEntries = computed(() => this.entries().filter((entry) => !entry.meta));
  protected readonly juniorRegularEntries = computed(() =>
    this.juniorEntries().filter((entry) => !entry.meta),
  );
  protected readonly solvedCount = computed(
    () => this.regularEntries().filter((entry) => entry.solutions.length > 0).length,
  );
  protected readonly juniorSolvedCount = computed(
    () => this.juniorRegularEntries().filter((entry) => entry.solutions.length > 0).length,
  );

  private entriesFor(
    pages: Readonly<Record<string, RiddlePageDefinition>>,
    includeUnknownAdultRiddles: boolean,
  ): readonly TeamProgressEntry[] {
    const liveById = new Map(this.game.riddles().map((riddle) => [riddle.id, riddle]));
    const knownIds = new Set<string>();
    const entries: TeamProgressEntry[] = [];

    for (const [id, page] of Object.entries(pages)) {
      const live = liveById.get(id);
      knownIds.add(id);
      entries.push({
        id,
        title: page.title,
        riddle: live,
        junior: isJuniorRiddle(id),
        meta: id === META_ID || id === JUNIOR_META_ID,
        solutions: live?.solutions ?? [],
      });
    }

    if (includeUnknownAdultRiddles) {
      for (const riddle of this.game.riddles()) {
        if (!knownIds.has(riddle.id) && isAdultRegularRiddle(riddle.id)) {
          entries.push({
            id: riddle.id,
            title: riddle.title,
            riddle,
            junior: false,
            meta: false,
            solutions: riddle.solutions,
          });
        }
      }
    }

    return entries;
  }

  protected isLocked(entry: TeamProgressEntry): boolean {
    if (entry.meta)
      return !(entry.junior ? this.juniorMetaUnlocked() : this.game.teamMetaUnlocked());
    if (!entry.riddle) return false;
    return !this.release.isUnlocked(entry.riddle);
  }

  protected isSolved(entry: TeamProgressEntry): boolean {
    return (
      entry.solutions.length > 0 &&
      (!entry.meta || (entry.junior ? this.juniorMetaUnlocked() : this.game.teamMetaUnlocked()))
    );
  }

  protected status(entry: TeamProgressEntry): string {
    if (!entry.riddle) return 'À venir';
    if (this.isSolved(entry)) return entry.meta ? '✓ Résolu' : '✓ Résolue';
    return entry.meta ? 'Non résolu' : 'Non résolue';
  }

  protected solverName(solution: RiddleSolution): string {
    return solution.participantId === MANUAL_SOLVER_ID
      ? 'Gestion (validation manuelle)'
      : solution.participantName;
  }
}
