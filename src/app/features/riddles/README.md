# Profils, énigmes et tableau de bord

La page `/enigmes` demande le **nom** du participant dans la section `#profil`.
Le Jour de l’AI y mène par le lien « Sauver le party », visible dès l’ouverture.
L’aperçu utilise `/apercu-ia/enigmes`.
Aucun courriel ni mot de passe n’est demandé. `AnonymousSession` utilise Firebase
Authentication pour conserver un identifiant dans le navigateur, puis
`ParticipantStore` enregistre le nom dans `participants/<uid>`. Un compte n’est
créé qu’à la première sauvegarde d’un nom valide, pas à chaque visite.

Le nom est limité à 60 caractères; les espaces sont normalisés et les noms vides
ou composés de caractères invisibles sont refusés. **Modifier mon nom** change le
nom du même profil. Les résolutions futures se rattachent à l’identifiant, jamais
au texte du nom : un changement de nom ne crée donc pas une nouvelle progression.
Deux personnes peuvent porter le même nom sans partager leur identifiant.
Chaque résolution conserve aussi le nom et le titre de l’énigme **au moment de la
réussite**, même si l’un ou l’autre est modifié ensuite.

Le profil se retrouve après un rechargement et se synchronise entre les onglets du
même navigateur et du même domaine. Un autre appareil, un autre navigateur ou
l’effacement des données du site crée une autre identité. Si le stockage du
navigateur est bloqué, la session fonctionne en mémoire jusqu’au rechargement.
Aucune récupération de profil ou fusion par nom n’est proposée.

La page publique `/avancement-equipe` résume la progression lorsque la partie est
en mode équipe. Elle liste les énigmes, leur état, les noms des personnes ayant
réussi et l’heure de chaque résolution, sans afficher les réponses privées. Elle
est aussi disponible dans l’aperçu sous `/apercu-ia/avancement-equipe`.

## Activation Firebase

Dans le projet `jourdelampe`, ouvrir **Authentication → Commencer**, puis
**Mode de connexion → Anonyme → Activer**. Cette méthode ne demande aucune
information supplémentaire au participant. Publier aussi `database.rules.json` :

```sh
npx --yes firebase-tools@15.34.1 deploy --only database --project jourdelampe
```

La lecture des noms est publique pour le futur tableau des résultats. Seul le
propriétaire authentifié peut créer ou modifier son profil. Les règles refusent
la suppression du profil, les noms vides, les champs inconnus et les écritures de
résolutions par le navigateur. Un échec d’enregistrement conserve le nom saisi et
ne débloque pas l’accès.

Référence : [authentification anonyme Firebase](https://firebase.google.com/docs/auth/web/anonymous-auth).

## Gérer les énigmes

Accès direct : `/gestion-enigmes`. Aucun lien public ne mène à ce tableau de bord.
Le mot de passe est vérifié par Firebase Authentication, avec un compte technique
distinct (`gestion-enigmes@jourdelampe.firebaseapp.com`) et le rôle Firebase
`gameAdmin: true`. Le mot de passe n’est stocké ni dans le dépôt ni dans le build.
La connexion est gardée en mémoire : recharger la page demande de se reconnecter.
Se connecter à la gestion ne change pas le profil de joueur du même navigateur.

Le tableau affiche le nom de chaque énigme, sa réponse, son état et toutes ses
résolutions (nom et heure de Montréal, avec les secondes). Il réserve les huit
dossiers prévus même si une entrée manque encore dans `game/catalog`; ces dossiers
apparaissent alors « À venir » jusqu’à leur configuration. Les énigmes et leurs
réponses sont configurées manuellement lors de leur intégration; le tableau de
bord ne propose ni ajout ni modification. Les pages intégrées sont **Zebra Pretzel**
(Zebra Pretzel, `/enigmes/zebra-pretzel`), **La Fourchette** (`/enigmes/la-fourchette`),
**Le début de la fin** (Matchmaker, `/enigmes/le-debut-de-la-fin`), **La
porcherie** (`/enigmes/la-porcherie`), **Sudoquoi?** (`/enigmes/sudoquoi`), **Crossword
Démineur** (`/enigmes/crossword-demineur`), **Arcade** (`/enigmes/arcade`) et
**Sens Dessus Dessous (in english!)** (`/enigmes/sens-dessus-dessous`). La gestion
indique « À définir » tant que la réponse finale privée n’a pas été fournie.

Le Matchmaker utilise l’identifiant `matchmaker-01`. Son entrée dans
`game/catalog/matchmaker-01` contient le titre « Le début de la fin », le `prompt`
provisoire « À venir » et l’ordre `2`. La réponse sera configurée dans
`riddleSecrets/matchmaker-01/{answer, normalizedAnswer}` lorsque le contenu sera fourni.
La page affiche quatorze extraits avec les champs « Artiste », « Début » et « Fin »,
puis quatorze phrases de chaque côté. Un point gauche puis un point droit
créent une association et la connexion est conservée dans l’interface.

La section **Joueurs enregistrés** suit en temps réel tous les profils de
`participants`, y compris ceux sans réussite. Chaque fiche affiche la progression
personnelle (nombre et pourcentage d’énigmes résolues), l’accès au méta selon le
mode courant, la dernière réussite et le détail des énigmes résolues ou restantes.
La contribution compte les énigmes dont le joueur a obtenu la première résolution
du groupe; plusieurs réussites au même horodatage sont créditées à chacun.
Ces compteurs utilisent seulement le catalogue et les résolutions de la partie
courante. Une remise à zéro conserve les profils et remet leurs compteurs à zéro.
Un changement de nom conserve la progression; deux profils du même nom restent
deux joueurs distincts. Cette section est affichée uniquement après connexion à
la gestion et ne modifie aucune donnée de jeu.

**Réinitialiser le jeu** demande deux confirmations : accepter la première,
puis taper `RÉINITIALISER` et confirmer la deuxième. Annuler l’une ou l’autre
n’écrit rien. La remise à zéro change l’identifiant de partie et efface les
résolutions, les essais et les preuves privées en une seule écriture. Elle conserve le
catalogue, les réponses attendues et les profils des participants.

Le choix **Individuel / En équipe** s’applique à tous les joueurs en temps réel,
sans confirmation supplémentaire ni suppression des réussites. Seul le compte
`gameAdmin` peut modifier `game/settings/mode`. Le mode reste conservé lors d’une
réinitialisation. Sans réglage enregistré, les parties existantes restent en équipe.

La gestion propose aussi le **Déblocage automatique** et le **Blocage manuel**.
En automatique, les énigmes régulières s’ouvrent dans l’ordre du catalogue, à
deux heures d’intervalle à partir de `EVENT.riddlesOpenAt`. En blocage manuel,
seul le bouton « Débloquer pour les joueurs » de chaque énigme régulière l’ouvre;
le bouton du méta n’existe pas. Une remise à zéro referme les déblocages manuels,
mais conserve le mode choisi. Le méta reste calculé à partir des résolutions et
s’ouvre uniquement lorsque toutes les énigmes régulières sont résolues.

## Réponses et résolutions

```text
game/
  settings/{mode: "individual" | "team", manualUnlock?: boolean}
  round/{id, resetAt}
  catalog/<riddleId>/{title, prompt, order, answerReady?, gridReady?, manualUnlocked?}
  solves/<riddleId>/<participantId>/
    participantId, participantName, riddleId, riddleTitle, roundId, solvedAt
  proofs/<participantId>/<riddleId>/{answer, roundId}
  attempts/<participantId>/<riddleId>/<attemptId>/
    kind, answer, normalizedAnswer, correct, participantName, roundId, submittedAt, target?
riddleSecrets/<riddleId>/{answer?, normalizedAnswer?, normalizedAliases?, gridAnswer?, surnames?}
```

Le catalogue, la partie en cours et les résolutions sont publics. Les réponses
attendues ne sont pas envoyées avec le catalogue. Au clic sur **Révéler la
réponse**, la page lit seulement le champ `answer` : Firebase l’autorise pour
un profil enregistré après une résolution personnelle en mode individuel, ou
après une résolution de l’équipe en mode équipe. Une remise à zéro efface
les résolutions et referme cet accès. Le reste des secrets et les preuves de
validation sont réservés à l’administrateur. Les anciennes branches
`riddles` et `riddleProgress` ne servent pas au jeu.

`RiddleSubmissions` vérifie le profil, normalise la réponse et soumet une preuve
privée accompagnée de la résolution en une écriture atomique. Les règles Firebase
comparent cette preuve à la réponse attendue **côté serveur**, exigent le nom du
profil authentifié et utilisent l’heure du serveur (`solvedAt`). Une réponse
incorrecte ne crée ni preuve ni résolution. Les accents, majuscules, espaces et
ponctuation ne comptent pas; les réponses doivent contenir des lettres ou chiffres.
Pour accepter d’autres formulations, ajouter leurs formes normalisées comme clés
avec la valeur `true` dans `riddleSecrets/<riddleId>/normalizedAliases`.

Chaque réponse finale, correcte ou incorrecte, est conservée dans l’historique
privé du participant, accessible à l’administrateur. Les essais corrects permettent
de restaurer la réponse validée en lecture seule; la liste des anciennes tentatives
n’est pas affichée au joueur. Le serveur vérifie aussi son verdict. Une bonne réponse
enregistre l’essai et la résolution atomiquement; une mauvaise réponse enregistre
seulement l’essai. Une erreur technique conserve la saisie et ne compte pas comme
une réponse incorrecte. Le popup de succès propose un retour au portail des énigmes.
Les vérifications partielles de grille (`kind: grid`) ne résolvent pas l’énigme.
Une grille complète est vérifiée automatiquement dès que son `gridAnswer` privé est
configuré; `gridReady` reste accepté dans le catalogue pour compatibilité, mais ne
bloque plus cette vérification.
Pour La Fourchette, la vérification est automatique une fois les dix mots cochés,
puis à chaque modification des lettres sélectionnées, et utilise un masque
binaire de 110 cases. Le secret peut contenir uniquement
`gridAnswer` en attendant la réponse finale; `answer` et `normalizedAnswer` doivent
toujours être configurés ensemble. Une grille correcte ne crée aucune résolution
finale et les règles refusent toute réussite finale sans réponse privée.
Pour Zebra, une grille correcte autorise ensuite les quatre vérifications
`kind: surname`, chacune portant le prénom ciblé dans `target`; les noms attendus
restent dans `riddleSecrets/<riddleId>/surnames` et ne sont jamais envoyés au
navigateur. Ces essais sont conservés dans l’historique administrateur sans
apparaître au joueur.
Le bouton et la touche Entrée envoient une réponse même avec une grille vide.
Sans réponse officielle dans le nœud privé, les essais sont enregistrés comme
non valides. Ajouter la solution privée active sa reconnaissance immédiatement;
l’ancien champ public `answerReady` ne sert plus de blocage.

Un essai incorrect est validé et enregistré en un seul appel serveur. Si le serveur
refuse ce verdict parce que la réponse est correcte, un second appel enregistre
atomiquement l’essai réussi, la preuve et la résolution. Une panne ou un refus des
deux verdicts reste une erreur technique, jamais une fausse réussite.
`RiddleReplies` fait tourner douze commentaires d’échec et cinq commentaires de
réussite. Chaque rotation avance uniquement après le verdict correspondant
du serveur, sans répétition dans une série ni à la jonction de deux séries.
Le nom courant accompagne le verdict, et la fenêtre de succès reprend le même
commentaire que le formulaire.
Voir `../zebra/README.md` pour la configuration privée de la première grille.

Une même personne ne peut résoudre qu’une fois la même énigme par partie. Plusieurs
personnes peuvent résoudre une énigme, et une réinitialisation leur permet toutes
de recommencer. L’identifiant de partie refuse les soumissions d’une partie
précédente, même si elles étaient en cours pendant la remise à zéro.

Les écritures passent par REST pour que les abonnements temps réel ne diffusent
jamais de résolution optimiste avant son acceptation par les règles. Aucun nom,
horodatage ou succès fourni uniquement par le navigateur n’est accepté sans
validation. Les tests de règles vérifient aussi les écritures atomiques forgées,
les suppressions, les faux noms et les horodatages imposés par un client.

## Progression et méta

`GameStore` écoute le catalogue, la partie, les résolutions et les réglages.
`PlayerProgress` fournit la progression du joueur selon le mode :

- **Individuel** : le méta exige une résolution personnelle de chaque énigme.
  Les résultats affichés et les informations débloquées suivent le profil courant.
- **En équipe** : chaque énigme doit avoir été résolue au moins une fois par
  quelqu’un pour débloquer le méta pour tout le monde. Les résultats et informations
  débloquées sont communs. Une réussite d’équipe n’attribue aucune résolution aux
  autres joueurs : ils peuvent encore résoudre l’énigme à leur nom.

La page prévoit huit dossiers ordinaires; les emplacements sans entrée Firebase
restent « À venir ». Deux résolutions du même dossier n’en remplacent jamais
un autre. Tant que les huit dossiers ne sont pas publiés et résolus selon le
mode actif, la carte du méta reste verrouillée. Une remise à zéro la verrouille
immédiatement; un changement de mode recalcule l’accès, sans effacer les réussites.

La carte finale ouvre `/enigmes/hommage-a-mon-pere` après déverrouillage. La grille accueille
les réponses des huit énigmes et conserve la saisie dans le navigateur, par profil
et par partie. Pour activer la validation finale, configurer `game/catalog/meta`
(titre, énoncé, ordre) et `riddleSecrets/meta` (réponse, réponse normalisée).
Le méta ne compte pas dans la progression des huit énigmes.

L’aperçu `/apercu-ia/enigmes/hommage-a-mon-pere` applique le même verrou : il faut réussir les
huit énigmes avant d’accéder à la grille du méta.

## Intégration publique

Toutes les pages d’énigmes utilisent `RiddlePage` avec l’ordre **titre → flavortext
→ champ de réponse → énigme**. Le contenu du puzzle est fourni dans un
`ng-template` et n’est créé qu’après disponibilité du profil enregistré. Le champ
de réponse est indépendant de la grille et du type d’énigme; `RiddleSubmissions`
continue d’enregistrer les essais dans Firebase, sans historique visible pour le joueur.

```html
<app-riddle-page riddleId="identifiant" title="Titre" flavorText="Texte d’ambiance">
  <ng-template>
    <!-- Contenu de l’énigme, sans second formulaire de réponse -->
  </ng-template>
</app-riddle-page>
```

`number` est facultatif et ajoute le numéro de dossier dans l’en-tête et le titre.
`answerLabel` est facultatif, avec « Réponse » par défaut. Zebra Pretzel précise
« Réponse (8 lettres) », La Fourchette « Réponse (12 lettres) »; les nouvelles
énigmes peuvent définir leur propre format.
Le gabarit retourne à la liste publique ou à celle de l’aperçu.

`RiddleAccess` crée le contenu de son `ng-template` seulement quand un nom a été
enregistré avec succès et que le profil est disponible. La page `RiddleHub`
l’utilise pour gérer le profil et n’active les formulaires intégrés et les
révélations qu’après l’enregistrement. Le catalogue reste visible sans profil.
Pour un autre usage, le composant accepte aussi un contenu conditionnel :

```html
<app-riddle-access>
  <ng-template>
    <!-- Composants d’énigmes et formulaires de réponse -->
  </ng-template>
</app-riddle-access>
```

Avant chaque soumission de réponse, appeler aussi
`ParticipantStore.requireParticipant()`. Cette méthode refuse une session sans
nom ou un profil indisponible. Modifier un nom déjà enregistré garde le jeu
monté et son état intact pendant la sauvegarde.

La page dédiée utilise `RiddleGame` pour le catalogue et `RiddleResults` pour
afficher le nom et l’heure de chaque résolution directement sur sa carte.
`Riddle` décrit uniquement ce qui peut être livré au navigateur. `RiddleProgress`
décrit une résolution confirmée. Ne jamais ajouter une réponse au modèle public.

Référence : [conditions de validation Firebase](https://firebase.google.com/docs/database/security/rules-conditions).
