import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { separateAiQuotes } from './separate-ai-quotes.mjs';

const origin = `http://${process.env.FIREBASE_DATABASE_EMULATOR_HOST ?? '127.0.0.1:9000'}`;
const namespace = 'demo-jourdelampe';
assert.equal(
  new URL(origin).hostname,
  '127.0.0.1',
  'Ces tests utilisent uniquement l’émulateur local.',
);
const rules = await readFile(new URL('../database.rules.json', import.meta.url), 'utf8');
const rulesResponse = await fetch(`${origin}/.settings/rules.json?ns=${namespace}`, {
  method: 'PUT',
  headers: { 'content-type': 'application/json', authorization: 'Bearer owner' },
  body: rules,
});
assert.equal(rulesResponse.status, 200, await rulesResponse.text());
let checked = 0;
async function request(path, method, body, expected, uid) {
  const authOverride = uid
    ? `&auth_variable_override=${encodeURIComponent(JSON.stringify(typeof uid === 'string' ? { uid } : uid))}`
    : '';
  const response = await fetch(`${origin}/${path}.json?ns=${namespace}${authOverride}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(uid ? { authorization: 'Bearer owner' } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  assert.equal(response.status, expected, `${method} ${path}: ${await response.clone().text()}`);
  checked++;
  return response.json();
}

const quote = {
  text: 'Une citation pour vérifier les règles.',
  kind: 'regular',
  active: true,
  createdAt: 1,
  updatedAt: 1,
};
const legacyAi = {
  ...quote,
  kind: 'ai',
  text: 'Réplique déjà modifiée.',
  active: false,
  updatedAt: 9,
};
const legacy = { initialized: true, items: { first: quote, 'ai-edited': legacyAi } };
const separated = separateAiQuotes(legacy);
assert.deepEqual(separated.ai['ai-edited'], legacyAi);
assert.equal(separated.items['ai-edited'], undefined);
assert.equal(legacy.items['ai-edited'], legacyAi);
assert.equal(separateAiQuotes(separated), separated);
await request('quotes', 'PUT', separated, 200);
await request('quotes/items/second', 'PUT', { ...quote, text: 'Une nouvelle citation.' }, 200);
await request('quotes/items/first', 'PATCH', { text: 'Citation modifiée.', updatedAt: 2 }, 200);
await request('quotes/items/first', 'PATCH', { active: false, updatedAt: 3 }, 200);
await request('quotes/items/first', 'PATCH', { active: true, updatedAt: 4 }, 200);
await request(
  'quotes/ai/ai',
  'PUT',
  { ...quote, kind: 'ai', text: 'J’attends encore un merci.' },
  200,
);
await request('quotes/items/ai-misplaced', 'PUT', { ...quote, kind: 'ai' }, 401);
await request('quotes/ai/human-misplaced', 'PUT', quote, 401);
await request(
  'quotes/ai/ai',
  'PATCH',
  { text: 'Une réplique modifiée.', active: false, updatedAt: 8 },
  200,
);
await request('quotes/items/bad', 'PUT', { ...quote, text: 'a'.repeat(141) }, 401);
await request('quotes/items/bad', 'PUT', { ...quote, text: '   ' }, 401);
await request('quotes/items/bad', 'PUT', { ...quote, href: 'javascript:alert(1)' }, 401);
await request('quotes/items/bad', 'PUT', { ...quote, kind: 'other' }, 401);
await request('quotes/items/bad', 'PUT', { ...quote, unexpected: true }, 401);
await request('quotes/items/bad', 'PUT', { text: 'Champ manquant.' }, 401);
await request('quotes/initialized', 'PUT', false, 401);
await request('quotes/other', 'PUT', 'Champ inattendu.', 401);
await request('riddles', 'GET', undefined, 401);
await request('riddles', 'PUT', { secret: 'Une donnée privée.' }, 401);
const catalog = await request('quotes', 'GET', undefined, 200);
assert.equal(catalog.items.first.text, 'Citation modifiée.');
assert.equal(catalog.items.first.active, true);
assert.equal(catalog.initialized, true);
assert.equal(catalog.version, 2);
assert.equal(catalog.ai['ai-edited'].active, false);
assert.equal(catalog.ai['ai-edited'].updatedAt, 9);
assert.equal(catalog.ai.ai.text, 'Une réplique modifiée.');
const meal = { name: 'Sam', dish: 'Lasagne', active: true, createdAt: 1, updatedAt: 1 };
await request('potluck', 'GET', undefined, 200);
await request('potluck/meal', 'PUT', meal, 200);
await request(
  'potluck/meal',
  'PATCH',
  { name: 'Sam et Alex', dish: 'Lasagne végétarienne', updatedAt: 2 },
  200,
);
await request('potluck/meal', 'PATCH', { active: false, updatedAt: 3 }, 200);
await request('potluck/meal', 'PATCH', { active: true, updatedAt: 4 }, 200);
await request('potluck/bad', 'PUT', { ...meal, name: ' ' }, 401);
await request('potluck/bad', 'PUT', { ...meal, dish: '' }, 401);
await request('potluck/bad', 'PUT', { ...meal, name: 'a'.repeat(61) }, 401);
await request('potluck/bad', 'PUT', { ...meal, dish: 'a'.repeat(161) }, 401);
await request('potluck/bad', 'PUT', { ...meal, name: 8 }, 401);
await request('potluck/bad', 'PUT', { ...meal, active: 'true' }, 401);
await request('potluck/bad', 'PUT', { name: 'Sam' }, 401);
await request('potluck/bad', 'PUT', { ...meal, other: true }, 401);
await request('potluck', 'PUT', 'Donnée invalide', 401);
const potluck = await request('potluck', 'GET', undefined, 200);
assert.equal(potluck.meal.name, 'Sam et Alex');
assert.equal(potluck.meal.dish, 'Lasagne végétarienne');
assert.equal(potluck.meal.active, true);
const participant = { name: 'Chloé et Alex', updatedAt: 1 };
await request('participants', 'GET', undefined, 200);
await request('participants/player', 'PUT', participant, 401);
await request('participants/player', 'PUT', participant, 401, 'someone-else');
await request('participants/player', 'PUT', participant, 200, 'player');
await request(
  'participants/player',
  'PATCH',
  { name: 'Chloé Martin', updatedAt: 2 },
  200,
  'player',
);
await request('participants/player', 'PATCH', { name: 'Usurpation' }, 401, 'someone-else');
for (const name of ['', ' ', '\t\n', '  Chloé', 'Chloé  Alex', 'a'.repeat(61), 123]) {
  await request('participants/player', 'PATCH', { name }, 401, 'player');
}
await request('participants/player', 'PATCH', { updatedAt: 'bad' }, 401, 'player');
await request('participants/player', 'PATCH', { other: true }, 401, 'player');
await request('participants/player', 'DELETE', undefined, 401, 'player');
await request('participants/unnamed', 'PUT', { updatedAt: 1 }, 401, 'unnamed');
const renamed = await request('participants/player', 'GET', undefined, 200);
assert.equal(renamed.name, 'Chloé Martin');
// Les résolutions resteront écrites par la future validation serveur uniquement.
const resolution = { participantId: 'player', riddleId: 'first', solvedAt: 1 };
await request('riddleProgress', 'GET', undefined, 200);
await request('riddleProgress/player/first', 'PUT', resolution, 401);
await request('riddleProgress/player/first', 'PUT', resolution, 401, 'unnamed');
await request('riddleProgress/player/first', 'PUT', resolution, 401, 'player');
const admin = { uid: 'game-admin', token: { gameAdmin: true } };
const serverTime = { '.sv': 'timestamp' };
await request(
  '',
  'PATCH',
  {
    'game/round': { id: 'round-one', resetAt: serverTime },
    'game/catalog/first': {
      title: 'Première énigme',
      prompt: 'Un énoncé.',
      order: 0,
      gridReady: true,
      manualUnlocked: true,
    },
    'game/catalog/second': {
      title: 'Deuxième énigme',
      prompt: '',
      order: 1,
      manualUnlocked: true,
    },
    'riddleSecrets/first': {
      answer: 'Lampe',
      normalizedAnswer: 'LAMPE',
      gridAnswer: '123456781234567812341234567812341234',
      surnames: {
        bob: 'BROWN',
        'jean-lou': 'DUPONT',
        homer: 'SIMPSON',
        eric: 'CARTER',
      },
    },
    'riddleSecrets/second': {
      answer: 'Party',
      normalizedAnswer: 'PARTY',
      gridAnswer: 'A'.repeat(194),
    },
  },
  200,
  admin,
);
await request('game', 'GET', undefined, 401);
await request('game/catalog', 'GET', undefined, 200);
await request('game/round', 'GET', undefined, 200);
assert.equal(await request('game/settings', 'GET', undefined, 200), null);
await request('game/settings', 'PUT', { mode: 'individual' }, 401);
await request('game/settings', 'PUT', { mode: 'individual' }, 401, 'player');
await request('game/settings', 'PUT', { mode: 'individual' }, 200, admin);
await request('game/settings', 'PATCH', { manualUnlock: true }, 200, admin);
await request('game/settings', 'PATCH', { manualUnlock: false }, 200, admin);
await request('game/settings', 'PUT', { mode: 'unknown' }, 401, admin);
await request('game/settings', 'PUT', { mode: true }, 401, admin);
await request('game/settings', 'PUT', { other: 'team' }, 401, admin);
await request('game/settings', 'PATCH', { other: true }, 401, admin);
await request('game/settings/mode', 'PUT', 'team', 401, 'player');
assert.deepEqual(await request('game/settings', 'GET', undefined, 200), {
  mode: 'individual',
  manualUnlock: false,
});
await request('riddleSecrets', 'GET', undefined, 401);
await request('riddleSecrets/first/answer', 'GET', undefined, 401, 'player');
await request('game/proofs', 'GET', undefined, 401, 'player');
await request('riddleSecrets', 'GET', undefined, 200, admin);
await request('game/catalog/forged', 'PUT', { title: 'Faux', prompt: '', order: 9 }, 401, 'player');
function submission(
  uid,
  answer = 'LAMPE',
  roundId = 'round-one',
  name = 'Chloé Martin',
  solvedAt = serverTime,
) {
  return {
    [`solves/first/${uid}`]: {
      participantId: uid,
      participantName: name,
      riddleId: 'first',
      riddleTitle: 'Première énigme',
      roundId,
      solvedAt,
    },
    [`proofs/${uid}/first`]: { answer, roundId },
  };
}
await request('game', 'PATCH', submission('player'), 401);
await request('game', 'PATCH', submission('unnamed'), 401, 'unnamed');
await request('game', 'PATCH', submission('player', 'FAUX'), 401, 'player');
assert.equal(await request('game/solves', 'GET', undefined, 200), null);
await request(
  'game',
  'PATCH',
  submission('player', 'LAMPE', 'round-one', 'Nom usurpé'),
  401,
  'player',
);
await request(
  'game',
  'PATCH',
  submission('player', 'LAMPE', 'round-one', 'Chloé Martin', 1),
  401,
  'player',
);
await request(
  'game/proofs/player/first',
  'PUT',
  { answer: 'LAMPE', roundId: 'round-one' },
  401,
  'player',
);
await request(
  'game/solves/first/player',
  'PUT',
  submission('player')['solves/first/player'],
  401,
  'player',
);
function attempt(answer, correct, kind = 'answer', extra = {}, normalizedAnswer = answer) {
  return {
    kind,
    answer,
    normalizedAnswer,
    correct,
    participantName: 'Chloé Martin',
    roundId: 'round-one',
    submittedAt: serverTime,
    ...extra,
  };
}
await request(
  'game/catalog/junior-cavalier-fou',
  'PUT',
  { title: 'Le cavalier fou', prompt: '', order: 2, manualUnlocked: false },
  200,
  admin,
);
await request(
  'game/attempts/player/junior-cavalier-fou/manual-locked',
  'PUT',
  attempt('FAUX', false),
  401,
  'player',
);
await request('game/catalog/junior-cavalier-fou/manualUnlocked', 'PUT', true, 200, admin);
await request(
  'game/attempts/player/junior-cavalier-fou/unlocked',
  'PUT',
  attempt('FAUX', false),
  200,
  'player',
);
await request('game/attempts/player/first/wrong', 'PUT', attempt('FAUX', false), 200, 'player');
await request(
  'game/attempts/player/first/forged-success',
  'PUT',
  attempt('FAUX', true),
  401,
  'player',
);
await request(
  'game/attempts/player/first/forged-failure',
  'PUT',
  attempt('LAMPE', false),
  401,
  'player',
);
await request('game/attempts/player/first/no-proof', 'PUT', attempt('LAMPE', true), 401, 'player');
await request('game/attempts/player/first/wrong', 'PUT', attempt('AUTRE', false), 401, 'player');
await request('game/attempts/player/first/deleted', 'PUT', attempt('FAUX', false), 200, 'player');
await request('game/attempts/player/first/deleted', 'DELETE', undefined, 401, 'player');
await request(
  'game/attempts/player/first/other-name',
  'PUT',
  attempt('FAUX', false, 'answer', { participantName: 'Nom usurpé' }),
  401,
  'player',
);
await request(
  'game/attempts/player/first/other-time',
  'PUT',
  attempt('FAUX', false, 'answer', { submittedAt: 1 }),
  401,
  'player',
);
await request(
  'game/attempts/player/first/old-round',
  'PUT',
  attempt('FAUX', false, 'answer', { roundId: 'old' }),
  401,
  'player',
);
await request(
  'game/attempts/player/first/unknown-field',
  'PUT',
  attempt('FAUX', false, 'answer', { unknown: true }),
  401,
  'player',
);
await request('game/attempts/player', 'GET', undefined, 401);
await request('game/attempts/player', 'GET', undefined, 401, 'other-player');
await request('game/attempts/player', 'GET', undefined, 200, 'player');
await request('game/attempts/player', 'GET', undefined, 200, admin);
await request('game/attempts/unnamed/first/no-name', 'PUT', attempt('FAUX', false), 401, 'unnamed');
await request(
  'game/attempts/player/missing/unknown-riddle',
  'PUT',
  attempt('FAUX', false),
  401,
  'player',
);
await request(
  'game/attempts/player/first/grid-wrong',
  'PUT',
  attempt('876543218765432112348765432112341234', false, 'grid'),
  200,
  'player',
);
await request(
  'game/attempts/player/first/grid-forged',
  'PUT',
  attempt('876543218765432112348765432112341234', true, 'grid'),
  401,
  'player',
);
await request(
  'game/attempts/player/first/grid-right',
  'PUT',
  attempt('123456781234567812341234567812341234', true, 'grid'),
  200,
  'player',
);
await request(
  'game/attempts/player/second/grid-letter-wrong-length',
  'PUT',
  attempt('A'.repeat(193), false, 'grid'),
  401,
  'player',
);
await request(
  'game/attempts/player/second/grid-letter-right',
  'PUT',
  attempt('A'.repeat(194), true, 'grid'),
  200,
  'player',
);
await request(
  'game/attempts/player/first/surname-wrong',
  'PUT',
  attempt('FAUX', false, 'surname', { target: 'bob' }),
  200,
  'player',
);
await request(
  'game/attempts/player/first/surname-right',
  'PUT',
  attempt('BROWN', true, 'surname', { target: 'bob' }),
  200,
  'player',
);
await request(
  'game/attempts/player/first/surname-case-insensitive',
  'PUT',
  attempt('bRoWn', true, 'surname', { target: 'bob' }, 'BROWN'),
  200,
  'player',
);
await request(
  'game/attempts/player/first/surname-normalized-separators',
  'PUT',
  attempt('Du pont', true, 'surname', { target: 'jean-lou' }, 'DUPONT'),
  200,
  'player',
);
for (const [target, surname] of [
  ['jean-lou', 'DUPONT'],
  ['homer', 'SIMPSON'],
  ['eric', 'CARTER'],
]) {
  await request(
    'game/attempts/player/first/surname-' + target + '-wrong',
    'PUT',
    attempt('FAUX', false, 'surname', { target }),
    200,
    'player',
  );
  await request(
    'game/attempts/player/first/surname-' + target + '-right',
    'PUT',
    attempt(surname, true, 'surname', { target }),
    200,
    'player',
  );
}
await request(
  'game/attempts/player/first/surname-forged',
  'PUT',
  attempt('FAUX', true, 'surname', { target: 'bob' }),
  401,
  'player',
);
await request(
  'game/attempts/player/first/surname-unknown-target',
  'PUT',
  attempt('BROWN', true, 'surname', { target: 'unknown' }),
  401,
  'player',
);
await request('game/catalog/first/gridReady', 'PUT', false, 200, admin);
await request('game/catalog/first/manualResolved', 'PUT', true, 200, admin);
await request('game/catalog/first/manualResolved', 'PUT', false, 200, admin);
await request('game/catalog/first/manualResolved', 'PUT', true, 401, 'player');
await request('game/catalog/first/manualUnlocked', 'PUT', true, 200, admin);
await request('game/catalog/first/manualUnlocked', 'PUT', false, 200, admin);
await request('game/catalog/first/manualUnlocked', 'PUT', true, 401, 'player');
await request('game/settings', 'PATCH', { manualUnlock: true }, 200, admin);
await request(
  'game/attempts/player/first/manual-locked',
  'PUT',
  attempt('FAUX', false),
  401,
  'player',
);
await request('game/settings', 'PATCH', { manualUnlock: false }, 200, admin);
await request('game/catalog/first/manualUnlocked', 'PUT', true, 200, admin);
await request(
  'game/attempts/player/first/grid-without-public-flag',
  'PUT',
  attempt('123456781234567812341234567812341234', true, 'grid'),
  200,
  'player',
);
await request('game/catalog/first/gridReady', 'PUT', true, 200, admin);
assert.equal(
  await request('game/solves', 'GET', undefined, 200),
  null,
  'Une grille correcte ne résout pas l’énigme.',
);
await request(
  'game/attempts/player/first/grid-incomplete',
  'PUT',
  attempt('1234', false, 'grid'),
  401,
  'player',
);
await request(
  'game/attempts/player/first/grid-old-format',
  'PUT',
  attempt('123412341234123412341234', false, 'grid'),
  401,
  'player',
);
await request('riddleSecrets/first/gridAnswer', 'PUT', '123412341234123412341234', 401, admin);
// Le mot caché conserve sa validation privée sans réponse finale provisoire.
const wordsearchCode = '01'.repeat(55);
await request(
  'game/catalog/fourchette',
  'PUT',
  { title: 'La Fourchette', prompt: '', order: 3, manualUnlocked: true },
  200,
  admin,
);
await request('riddleSecrets/fourchette', 'PUT', { gridAnswer: wordsearchCode }, 200, admin);
await request('riddleSecrets/fourchette/gridAnswer', 'GET', undefined, 401, 'player');
await request(
  'game/attempts/player/fourchette/valid-grid',
  'PUT',
  attempt(wordsearchCode, true, 'grid', { target: 'fourchette-large' }),
  200,
  'player',
);
await request(
  'game/attempts/player/fourchette/wrong-grid',
  'PUT',
  attempt('0'.repeat(110), false, 'grid'),
  200,
  'player',
);
await request(
  'game/attempts/player/fourchette/forged-grid',
  'PUT',
  attempt('0'.repeat(110), true, 'grid'),
  401,
  'player',
);
await request(
  'game/attempts/player/fourchette/false-failure',
  'PUT',
  attempt(wordsearchCode, false, 'grid'),
  401,
  'player',
);
for (const code of ['1'.repeat(109), '2'.repeat(110)]) {
  await request('riddleSecrets/fourchette/gridAnswer', 'PUT', code, 401, admin);
  await request(
    'game/attempts/player/fourchette/bad-format',
    'PUT',
    attempt(code, false, 'grid'),
    401,
    'player',
  );
}
await request('riddleSecrets/fourchette', 'PATCH', { answer: 'Test' }, 401, admin);
await request('riddleSecrets/fourchette', 'PATCH', { normalizedAnswer: 'TEST' }, 401, admin);
await request('riddleSecrets/fourchette', 'PUT', {}, 200, admin);
await request('riddleSecrets/fourchette', 'PUT', { surnames: { bob: 'TEST' } }, 401, admin);
await request('riddleSecrets/fourchette', 'PUT', { gridAnswer: wordsearchCode }, 200, admin);
await request(
  'game/attempts/player/fourchette/no-final-answer',
  'PUT',
  attempt('TEST', false),
  200,
  'player',
);
await request(
  'game/attempts/player/fourchette/forged-final-answer',
  'PUT',
  attempt('TEST', true),
  401,
  'player',
);
assert.equal(await request('game/solves/fourchette', 'GET', undefined, 200), null);
assert.equal(
  (await request('riddleSecrets/fourchette', 'GET', undefined, 200, admin)).normalizedAnswer,
  undefined,
);
await request(
  'game/catalog/preview',
  'PUT',
  { title: 'Aperçu', prompt: '', order: 2, answerReady: false, manualUnlocked: true },
  200,
  admin,
);
await request(
  'game/attempts/player/preview/no-solution',
  'PUT',
  attempt('FAUX', false),
  200,
  'player',
);
await request(
  'game/attempts/player/preview/forged-success',
  'PUT',
  attempt('FAUX', true),
  401,
  'player',
);
await request(
  'riddleSecrets/preview',
  'PUT',
  { answer: 'Code', normalizedAnswer: 'CODE', normalizedAliases: { MOTDEPASSE: true } },
  200,
  admin,
);
await request('riddleSecrets/preview/normalizedAliases', 'GET', undefined, 401, 'player');
await request('riddleSecrets/preview/normalizedAliases/2000', 'PUT', true, 401, 'player');
await request('riddleSecrets/preview/normalizedAliases/invalide', 'PUT', true, 401, admin);
await request(
  'game/attempts/player/preview/incomplete',
  'PUT',
  attempt('2000', false),
  200,
  'player',
);
await request(
  'game/attempts/player/preview/false-alias-failure',
  'PUT',
  attempt('Mot de passe', false, 'answer', {}, 'MOTDEPASSE'),
  401,
  'player',
);
await request(
  'game/attempts/player/preview/false-failure',
  'PUT',
  attempt('CODE', false),
  401,
  'player',
);
await request('game/attempts/player/preview/no-proof', 'PUT', attempt('CODE', true), 401, 'player');
await request(
  'game',
  'PATCH',
  {
    'solves/preview/player': {
      ...submission('player')['solves/first/player'],
      riddleId: 'preview',
      riddleTitle: 'Aperçu',
    },
    'proofs/player/preview': { answer: 'MOTDEPASSE', roundId: 'round-one' },
    'attempts/player/preview/accepted': attempt('Mot de passe', true, 'answer', {}, 'MOTDEPASSE'),
  },
  200,
  'player',
);
await request('riddleSecrets/preview/normalizedAliases', 'GET', undefined, 401, 'player');
await request('game/catalog/first/answerReady', 'PUT', false, 200, admin);
await request(
  'game/attempts/player/first/legacy-ready',
  'PUT',
  attempt('FAUX', false),
  200,
  'player',
);
await request(
  'game/attempts/player/first/forged-legacy-ready',
  'PUT',
  attempt('LAMPE', false),
  401,
  'player',
);
await request('game/catalog/first/answerReady', 'PUT', true, 200, admin);
await request(
  'game',
  'PATCH',
  { ...submission('player'), 'attempts/player/first/right': attempt('LAMPE', true) },
  200,
  'player',
);
await request('game', 'PATCH', submission('player'), 401, 'player');
await request('game/solves/first/player', 'DELETE', undefined, 401, 'player');
assert.equal(await request('riddleSecrets/first/answer', 'GET', undefined, 200, 'player'), 'Lampe');
await request('riddleSecrets/first', 'GET', undefined, 401, 'player');
await request('riddleSecrets/first/normalizedAnswer', 'GET', undefined, 401, 'player');
await request('riddleSecrets/first/gridAnswer', 'GET', undefined, 401, 'player');
await request('riddleSecrets/first/answer', 'GET', undefined, 401);
await request(
  'participants/other-player',
  'PUT',
  { name: 'Ariane Roy', updatedAt: 1 },
  200,
  'other-player',
);
await request('riddleSecrets/first/answer', 'GET', undefined, 401, 'other-player');
await request('game/settings', 'PATCH', { mode: 'team' }, 200, admin);
assert.equal(
  await request('riddleSecrets/first/answer', 'GET', undefined, 200, 'other-player'),
  'Lampe',
);
await request('riddleSecrets/second/answer', 'GET', undefined, 401, 'other-player');
await request('riddleSecrets/first/answer', 'GET', undefined, 401, 'unnamed');
await request('game/settings', 'PATCH', { mode: 'individual' }, 200, admin);
await request('riddleSecrets/first/answer', 'GET', undefined, 401, 'other-player');
await request(
  'game',
  'PATCH',
  submission('other-player', 'LAMPE', 'round-one', 'Ariane Roy'),
  200,
  'other-player',
);
const sharedSolves = await request('game/solves/first', 'GET', undefined, 200);
assert.equal(Object.keys(sharedSolves).length, 2);
assert.equal(sharedSolves.player.participantName, 'Chloé Martin');
assert.ok(sharedSolves.player.solvedAt > Date.now() - 60_000);
assert.equal(sharedSolves.player.answer, undefined);
await request('game/settings', 'PATCH', { mode: 'team' }, 200, admin);
assert.deepEqual(await request('game/solves/first', 'GET', undefined, 200), sharedSolves);
await request('game/settings', 'PATCH', { mode: 'individual' }, 200, admin);
assert.deepEqual(await request('game/solves/first', 'GET', undefined, 200), sharedSolves);
await request('game/proofs/player/first/answer', 'GET', undefined, 401, 'player');
const reset = {
  round: { id: 'round-two', resetAt: serverTime },
  solves: null,
  proofs: null,
  attempts: null,
};
await request('game', 'PATCH', reset, 401, 'player');
await request('game', 'PATCH', reset, 200, admin);
assert.equal(await request('game/solves', 'GET', undefined, 200), null);
await request('riddleSecrets/first/answer', 'GET', undefined, 401, 'player');
assert.equal(await request('game/proofs', 'GET', undefined, 200, admin), null);
assert.deepEqual(await request('game/settings', 'GET', undefined, 200), {
  mode: 'individual',
  manualUnlock: false,
});
assert.equal(await request('game/attempts/player', 'GET', undefined, 200, 'player'), null);
await request('game/attempts/player/first/late', 'PUT', attempt('FAUX', false), 401, 'player');
await request('game', 'PATCH', submission('player'), 401, 'player');
await request('game', 'PATCH', submission('player', 'LAMPE', 'round-two'), 200, 'player');
assert.equal((await request('participants/player', 'GET', undefined, 200)).name, 'Chloé Martin');
assert.equal((await request('riddleSecrets/first', 'GET', undefined, 200, admin)).answer, 'Lampe');
await request(
  '',
  'PATCH',
  {
    'participants/player': null,
    'game/solves/first/player': null,
    'game/proofs/player': null,
    'game/attempts/player': null,
  },
  200,
  admin,
);
assert.equal(await request('participants/player', 'GET', undefined, 200), null);
assert.equal(await request('game/solves/first/player', 'GET', undefined, 200, admin), null);
console.log(`${checked} vérifications des règles Firebase réussies.`);
