import { inject, Injectable } from '@angular/core';
import { AnonymousSession } from '../../core/services/anonymous-session';
import { DatabaseWriteError, FirebaseRest } from '../../core/services/firebase-rest';
import { GameStore } from './game-store';
import { normalizeAnswer, validGridCode } from './game.model';
import { ParticipantStore } from './participant-store';
import {
  isAdultRegularRiddle,
  isJuniorRegularRiddle,
  JUNIOR_META_ID,
  META_ID,
} from './riddle-pages';
import { PlayerProgress } from './player-progress';
import { RiddleRelease, RIDDLE_PREVIEW } from './riddle-release';

const SERVER_TIME = { '.sv': 'timestamp' };
const denied = (error: unknown) =>
  error instanceof DatabaseWriteError && (error.status === 401 || error.status === 403);

@Injectable({ providedIn: 'root' })
export class RiddleSubmissions {
  private readonly participants = inject(ParticipantStore);
  private readonly session = inject(AnonymousSession);
  private readonly game = inject(GameStore);
  private readonly database = inject(FirebaseRest);
  private readonly release = inject(RiddleRelease);
  private readonly preview = inject(RIDDLE_PREVIEW);
  private readonly progress = inject(PlayerProgress);

  submit(riddleId: string, answer: string): Promise<boolean> {
    return this.check(riddleId, answer, 'answer');
  }
  checkGrid(riddleId: string, code: string, version?: string): Promise<boolean> {
    return this.check(riddleId, code, 'grid', version);
  }
  checkSurname(riddleId: string, target: string, surname: string): Promise<boolean> {
    return this.check(riddleId, surname, 'surname', target);
  }

  private async check(
    riddleId: string,
    answer: string,
    kind: 'answer' | 'grid' | 'surname',
    target?: string,
  ): Promise<boolean> {
    const participant = this.participants.requireParticipant();
    const riddle = this.game.riddles().find((item) => item.id === riddleId);
    const round = this.game.round();
    if (!this.game.ready() || !riddle || !round)
      throw new Error('Cette énigme est indisponible pour le moment.');
    if (
      (isAdultRegularRiddle(riddleId) || isJuniorRegularRiddle(riddleId)) &&
      !this.release.isUnlocked(riddle, riddleId)
    )
      throw new Error('Cette énigme est verrouillée pour le moment.');
    if (!this.preview && riddleId === META_ID && !this.progress.metaUnlocked()) {
      throw new Error('Le méta reste verrouillé jusqu’à la résolution de toutes les énigmes.');
    }
    if (!this.preview && riddleId === JUNIOR_META_ID && !this.progress.juniorMetaUnlocked()) {
      throw new Error('Le méta junior reste verrouillé jusqu’à la résolution des quatre énigmes.');
    }
    const normalized = normalizeAnswer(answer);
    if (!normalized || answer.length > 200 || normalized.length > 200)
      throw new Error('Entre une réponse de 200 caractères ou moins.');
    if (kind === 'grid' && !validGridCode(answer))
      throw new Error('Complète la grille avant de la vérifier.');
    if (kind === 'grid' && target !== undefined && !/^[a-z][a-z-]{0,63}$/u.test(target))
      throw new Error('La version de la grille est invalide.');
    if (kind === 'surname' && (!target || !/^[a-z][a-z-]{0,63}$/u.test(target)))
      throw new Error('Le prénom à vérifier est invalide.');
    if (
      kind === 'answer' &&
      riddle.solutions.some((solution) => solution.participantId === participant.id)
    )
      return true;
    const attemptPath = `attempts/${participant.id}/${riddle.id}/${crypto.randomUUID()}`;
    const attempt = {
      kind,
      answer: answer.trim(),
      normalizedAnswer: normalized,
      participantName: participant.name,
      roundId: round.id,
      submittedAt: SERVER_TIME,
      ...(target ? { target } : {}),
    };
    const token = await this.session.token();
    const success: Record<string, unknown> = { [attemptPath]: { ...attempt, correct: true } };
    if (kind === 'answer') {
      success[`solves/${riddle.id}/${participant.id}`] = {
        participantId: participant.id,
        participantName: participant.name,
        riddleId: riddle.id,
        riddleTitle: riddle.title,
        roundId: round.id,
        solvedAt: SERVER_TIME,
      };
      success[`proofs/${participant.id}/${riddle.id}`] = { answer: normalized, roundId: round.id };
    }
    try {
      // Les essais incorrects, plus fréquents, ne nécessitent qu’un aller-retour.
      // Le serveur vérifie le verdict; une bonne réponse est enregistrée ensuite avec sa résolution.
      await this.database.update('game', { [attemptPath]: { ...attempt, correct: false } }, token);
      return false;
    } catch (error: unknown) {
      if (denied(error)) {
        try {
          await this.database.update('game', success, token);
          return true;
        } catch (successError: unknown) {
          if (denied(successError)) {
            throw new Error(
              kind === 'grid'
                ? 'La vérification de la grille n’est pas configurée. Publie les règles Firebase et la solution privée, puis réessaie.'
                : 'La validation de cette énigme n’est pas configurée. Renseigne la réponse privée, puis réessaie.',
            );
          }
        }
      }
      throw new Error(
        'La réponse n’a pas pu être vérifiée et enregistrée. Réessaie dans un instant.',
      );
    }
  }
}
