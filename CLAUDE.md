# Binette

App web de suivi de potager, en français, pour iPhone d'abord. Sans dépendance ni compilation : le dépôt est servi tel quel par GitHub Pages.

- `npm test` : calculs. `npm start` : app sur http://localhost:8080.
- L'auteur ne code pas : expliquer simplement, étape par étape.
- Le DevBlog fait foi. Avant chaque étape, présenter ses points « Proposé, à valider » et attendre l'accord.
- Ne jamais inventer une donnée de culture : `null` s'affiche « Non renseigné ». Deux sources par espèce.
- Plantes : dix dans `js/especes.js` et une cinquantaine dans `js/plus.js`, écrites à la main (sources françaises, `plus: true`, mois fixes) ; les autres dans `js/base.js`, fabriqué par `outils/importer.py` (ne pas le modifier à la main). Seuls les mois de `base.js` sont calculés d'après le gel de la ville. Dessins : `js/legumes.js`, `js/legumes-base.js` et `js/legumes-plus.js`. `courante(e)` : les dix plantes proposées en premier.
- Variétés : `js/varietes.js` donne les mois (semis, plantation, récolte, floraison) et les jours propres à chaque variété, avec leurs sources. On peut le compléter à la main ; ne rien y déduire. Priorité : saisie de l'utilisateur, puis variété, puis espèce (`infoVariete`, `reperes`, `moisArbre`).
- Verger : `js/arbres.js` donne les repères par espèce. Un arbre ne demande que sa variété, sa date de plantation et son âge ; `mois` ne garde que les mois corrigés à la main.
- Les modifications se font dans le plan 2D, jamais dans la vue en perspective.
- Il peut y avoir plusieurs potagers (`jardins`, celui affiché est `actif`). Chacun est une grille de 8 à 48 cases de côté, une case étant notée `y * 100 + x` ; une culture est un rectangle de cases posé sur la terre de son `jardin`. Des gens ont déjà des données : tout changement de format passe par une nouvelle `version` reprise sans perte dans `lireSauvegarde`, avec un test.
- Le plan s'ouvre verrouillé (`plan.mode` = `lire`) : rien ne s'y trace avant « Modifier », et quitter l'onglet le reverrouille.
- `js/potager.js` calcule, `js/meteo.js` interroge Open-Meteo, `js/plan.js` gère la grille, `js/scene.js` la vue illustrée, `js/stockage.js` est le seul à toucher aux données, `js/app.js` affiche.
- Après toute modification de l'app, lancer `npm run version-app` : `sw.js` sert la copie du téléphone et ne se met à jour que si les empreintes de fichiers changent. Un test échoue en cas d'oubli.
- Questions et suppressions : jamais `confirm()`. `demander()` pose la question dans l'app, `supprimer()` enregistre avec un bouton « Annuler », `rafraichir()` attend la fermeture d'une fiche ouverte. Les boutons sont en relief et s'enfoncent (classe `presse`) : garder ce style.
- Fiche d'un arbre ou d'un petit fruit : taille, floraison et récolte viennent de `REPERES` (`arbreDe`).
- Menu du bas : cinq boutons. Verger est dans Jardin ; Réglages et Idées s'ouvrent depuis l'accueil.
- Balcon : `type: 'balcon'`, cases de 20 cm. `terre` est toujours déduite de `bacs` : passer par `poserBac` et `oterBac`, jamais par `redessiner`. Une culture tient dans un seul bac. Le bilan d'eau de la météo ne vaut pas pour les pots.
- Graines : `js/graines.js`. `annee` est la date limite saisie par l'utilisateur, jamais devinée. `stock: 'achat'` = liste d'achats, sans sachet réel.
- Godets : `js/godets.js`. Une plaque (`plaques`) est une grille, un lot (`godets`) est une plante semée dans des `cases` `{ numéro: seme | leve | rate }`. Un godet n'a qu'un lot. Repiquer retire les godets et crée la culture dans le même enregistrement.
- Culture : `releve` (stade noté à la main), `recoltes`, `note` et `godet` (date du semis) sont facultatifs. Sauvegarde actuelle : version 6.
- Idées remises à plus tard : `IDEES.md`.
- Dépôt public : aucune donnée personnelle ni clé.
