'use strict'

const { randomUUID } = require('node:crypto')

const nodeExpressModules = [
  {
    title: 'Fondations Node.js',
    description:
      'Comprendre le runtime Node.js, les modules et la programmation asynchrone avant de construire une API.',
    lessons: [
      {
        title: 'Modules et exécution côté serveur',
        content: `Objectif : savoir exécuter du JavaScript hors du navigateur et organiser son code en modules.

1. Installer Node.js et vérifier la version avec node --version.
2. Créer un premier fichier et lancer un script avec node app.js.
3. Importer et exporter des fonctions avec les modules ES (import/export).`,
      },
      {
        title: 'Asynchrone, promesses et async/await',
        content: `Objectif : gérer les opérations longues sans bloquer le serveur.

1. Distinguer le code synchrone du code asynchrone.
2. Enchaîner des promesses avec then/catch puis avec async/await.
3. Centraliser les erreurs asynchrones avec try/catch.`,
      },
      {
        title: 'Premier serveur HTTP',
        content: `Objectif : créer un serveur minimal et comprendre le cycle requête/réponse.

1. Utiliser le module natif http pour écouter sur un port.
2. Lire la méthode, l'URL et les en-têtes d'une requête.
3. Renvoyer une réponse JSON avec le bon code de statut.`,
      },
    ],
  },
  {
    title: 'API avec Express',
    description:
      'Construire une API REST lisible avec Express, des middlewares et une gestion d\'erreurs centralisée.',
    lessons: [
      {
        title: 'Routage et middlewares',
        content: `Objectif : organiser les routes et factoriser les traitements communs.

1. Créer un routeur Express et déclarer les routes CRUD.
2. Utiliser express.json() pour lire le corps des requêtes.
3. Écrire un middleware de journalisation réutilisable.`,
      },
      {
        title: 'Validation des entrées',
        content: `Objectif : refuser les données invalides avant qu'elles atteignent la base.

1. Définir un schéma de validation pour chaque route sensible.
2. Renvoyer une erreur 400 détaillant les champs invalides.
3. Utiliser un middleware de validation commun à plusieurs routes.`,
      },
      {
        title: 'Gestion centralisée des erreurs',
        content: `Objectif : produire des réponses d'erreur cohérentes dans toute l'API.

1. Créer un middleware d'erreur à quatre arguments.
2. Distinguer les erreurs métier des erreurs inattendues.
3. Masquer les détails techniques en production et journaliser le reste.`,
      },
    ],
  },
  {
    title: 'Qualité et mise en production',
    description:
      'Tester, sécuriser et configurer une application Node.js prête à être déployée.',
    lessons: [
      {
        title: 'Tests d\'API',
        content: `Objectif : vérifier automatiquement le comportement des routes.

1. Choisir un outil de test (Vitest, Supertest).
2. Tester une route de succès et une route d'erreur.
3. Isoler la base de données de test du reste du projet.`,
      },
      {
        title: 'Sécurité et CORS',
        content: `Objectif : protéger l'API contre les abus les plus courants.

1. Configurer CORS pour n'autoriser que le frontend connu.
2. Ajouter des en-têtes de sécurité avec Helmet.
3. Limiter la taille du corps des requêtes et valider les entrées.`,
      },
      {
        title: 'Variables d\'environnement et déploiement',
        content: `Objectif : séparer la configuration du code et déployer sereinement.

1. Charger les secrets depuis un fichier .env non versionné.
2. Valider la configuration au démarrage de l'application.
3. Construire le projet et lancer la version compilée en production.`,
      },
    ],
  },
]

const nodeExpressModulesVariant = nodeExpressModules

const curricula = {
  'Introduction à TypeScript': {
    description:
      'Apprenez les bases de TypeScript : types, interfaces, génériques et configuration de projet.',
    modules: [
      {
        title: 'Types et bases du langage',
        description:
          'Écrire du JavaScript typé et comprendre l\'inférence de TypeScript.',
        lessons: [
          {
            title: 'Pourquoi TypeScript ?',
            content: `Objectif : comprendre l'intérêt d'un typage statique dans un projet JavaScript.

1. Comparer un même exemple en JavaScript et en TypeScript.
2. Repérer les erreurs détectées dès la compilation.
3. Installer TypeScript et lancer son premier fichier .ts.`,
          },
          {
            title: 'Types primitifs et inférence',
            content: `Objectif : typer les valeurs du quotidien sans surcharger le code.

1. Manipuler string, number, boolean, null et undefined.
2. Laisser TypeScript inférer les types des variables simples.
3. Annoter explicitement lorsqu'une valeur peut changer de type.`,
          },
          {
            title: 'Fonctions et paramètres typés',
            content: `Objectif : sécuriser les entrées et les sorties des fonctions.

1. Typer les paramètres et la valeur de retour.
2. Utiliser les paramètres optionnels et les valeurs par défaut.
3. Retourner des unions pour représenter les cas d'erreur.`,
          },
        ],
      },
      {
        title: 'Interfaces, classes et génériques',
        description:
          'Modéliser des données et des comportements avec les outils avancés du langage.',
        lessons: [
          {
            title: 'Interfaces et alias de types',
            content: `Objectif : décrire la forme des objets de façon réutilisable.

1. Déclarer une interface pour un objet métier.
2. Comparer interface et type alias selon les besoins.
3. Composer des types avec les propriétés optionnelles et les unions.`,
          },
          {
            title: 'Classes et modificateurs d\'accès',
            content: `Objectif : encapsuler l'état et exposer une API claire.

1. Déclarer une classe avec un constructeur typé.
2. Utiliser public, private et readonly à bon escient.
3. Implémenter une interface dans une classe.`,
          },
          {
            title: 'Génériques essentiels',
            content: `Objectif : écrire du code réutilisable sans perdre le typage.

1. Créer une fonction générique simple.
2. Contraindre un générique avec extends.
3. Réutiliser un générique dans une classe ou une interface.`,
          },
        ],
      },
      {
        title: 'Configuration et outillage',
        description:
          'Configurer TypeScript et organiser un projet maintenable.',
        lessons: [
          {
            title: 'tsconfig et compilation',
            content: `Objectif : comprendre les options essentielles du compilateur.

1. Générer un tsconfig.json et identifier les options clés.
2. Activer strict et corriger les erreurs qui apparaissent.
3. Compiler vers JavaScript et vérifier le dossier de sortie.`,
          },
          {
            title: 'Organisation d\'un projet strict',
            content: `Objectif : structurer les fichiers pour faciliter la lecture et les tests.

1. Séparer types, services et points d'entrée.
2. Éviter les any et préférer les types précis.
3. Importer les types avec import type lorsque c'est possible.`,
          },
          {
            title: 'Débogage et bonnes pratiques',
            content: `Objectif : diagnostiquer rapidement les erreurs de typage.

1. Lire un message d'erreur TypeScript et localiser le fichier concerné.
2. Utiliser les types utilitaires (Partial, Pick, Record).
3. Adopter une convention de nommage cohérente.`,
          },
        ],
      },
    ],
  },

  'Développement Web avec Node.js et Express': {
    description:
      'Créez des APIs REST modernes avec Node.js, Express 5 et TypeScript strict.',
    modules: nodeExpressModules,
  },

  'Développement Web avecNode.js et Express': {
    description:
      'Créez des APIs REST modernes avec Node.js, Express 5 et TypeScript strict.',
    modules: nodeExpressModulesVariant,
  },

  'Formation Node.js et TypeScript': {
    description:
      'Formation complète pour développer, tester et déployer une API Node.js en TypeScript.',
    modules: nodeExpressModules,
  },

  'Bases de données SQL et MySQL': {
    description:
      'Modélisation de données, requêtes SQL, jointures, indexation et optimisation avec MySQL.',
    modules: [
      {
        title: 'Fondamentaux SQL',
        description:
          'Interroger une base de données relationnelle avec le langage SQL.',
        lessons: [
          {
            title: 'Introduction à SQL',
            content: `Objectif : comprendre le rôle d'une base relationnelle et du langage SQL.

1. Identifier tables, lignes et colonnes.
2. Se connecter à une base MySQL avec le client en ligne de commande.
3. Créer une première table et insérer quelques lignes.`,
          },
          {
            title: 'Les requêtes SELECT',
            content: `Objectif : lire les données dont on a besoin.

1. Sélectionner toutes les colonnes puis seulement certaines.
2. Renommer les colonnes avec un alias.
3. Éviter SELECT * dans une requête de production.`,
          },
          {
            title: 'Filtres, tri et agrégats',
            content: `Objectif : préciser et résumer les résultats d'une requête.

1. Filtrer avec WHERE et les opérateurs de comparaison.
2. Trier avec ORDER BY et limiter avec LIMIT.
3. Calculer des totaux avec COUNT, SUM et AVG.`,
          },
        ],
      },
      {
        title: 'Bases de MySQL',
        description:
          'Créer des tables cohérentes et relier les données entre elles.',
        lessons: [
          {
            title: 'Création des tables',
            content: `Objectif : définir un schéma fiable avec CREATE TABLE.

1. Choisir les types de colonnes adaptés.
2. Ajouter une clé primaire et des contraintes NOT NULL.
3. Modifier une table avec ALTER TABLE.`,
          },
          {
            title: 'Relations entre les tables',
            content: `Objectif : modéliser les liens entre les données.

1. Distinguer relation un-à-plusieurs et plusieurs-à-plusieurs.
2. Ajouter une clé étrangère avec ON DELETE CASCADE si pertinent.
3. Créer une table de jonction pour une relation plusieurs-à-plusieurs.`,
          },
          {
            title: 'Jointures SQL',
            content: `Objectif : combiner les données de plusieurs tables.

1. Écrire une jointure interne avec INNER JOIN.
2. Utiliser LEFT JOIN pour conserver les lignes sans correspondance.
3. Éviter les produits cartésiens en soignant les conditions de jointure.`,
          },
        ],
      },
      {
        title: 'Performance et administration',
        description:
          'Rendre les requêtes rapides et sécuriser les données dans le temps.',
        lessons: [
          {
            title: 'Index et plans d\'exécution',
            content: `Objectif : accélérer les requêtes sans dégrader les écritures.

1. Identifier une colonne souvent filtrée ou triée.
2. Créer un index et comparer le plan d'exécution.
3. Éviter les index inutiles sur des colonnes peu sélectives.`,
          },
          {
            title: 'Transactions et intégrité',
            content: `Objectif : garantir que plusieurs opérations réussissent ensemble.

1. Encadrer plusieurs requêtes avec BEGIN et COMMIT.
2. Annuler une opération avec ROLLBACK en cas d'erreur.
3. Choisir un niveau d'isolation adapté au besoin métier.`,
          },
          {
            title: 'Sauvegarde et maintenance',
            content: `Objectif : protéger les données et garder la base saine.

1. Planifier une sauvegarde logique avec mysqldump.
2. Vérifier régulièrement la restauration d'une sauvegarde.
3. Surveiller la taille des tables et les requêtes lentes.`,
          },
        ],
      },
    ],
  },

  'Sécurité et authentification JWT': {
    description:
      'Mettez en place l\'authentification par jeton JWT, refresh tokens et contrôle d\'accès basé sur les rôles.',
    modules: [
      {
        title: 'Fondamentaux de la sécurité web',
        description:
          'Identifier les menaces courantes et protéger les données sensibles.',
        lessons: [
          {
            title: 'Menaces courantes',
            content: `Objectif : reconnaître les attaques les plus fréquentes.

1. Comprendre l'injection SQL et la validation des entrées.
2. Repérer le cross-site scripting (XSS) et le cross-site request forgery (CSRF).
3. Appliquer le principe du moindre privilège.`,
          },
          {
            title: 'Hachage des mots de passe',
            content: `Objectif : stocker les mots de passe sans jamais pouvoir les lire.

1. Distinguer chiffrement, encodage et hachage.
2. Utiliser bcrypt avec un coût adapté.
3. Ne jamais journaliser un mot de passe en clair.`,
          },
          {
            title: 'Bonnes pratiques de session',
            content: `Objectif : protéger la session après la connexion.

1. Définir une durée de vie courte pour les jetons d'accès.
2. Transmettre les jetons de façon sécurisée (HTTPS, en-têtes).
3. Prévoir la déconnexion et la révocation d'une session.`,
          },
        ],
      },
      {
        title: 'Authentification par jetons',
        description:
          'Émettre, vérifier et renouveler des jetons JWT en toute sécurité.',
        lessons: [
          {
            title: 'Structure d\'un JWT',
            content: `Objectif : lire et comprendre un jeton JWT.

1. Identifier les trois parties : en-tête, charge utile et signature.
2. Lire les champs standard (sub, exp, iat).
3. Comprendre que le contenu est signé mais pas chiffré.`,
          },
          {
            title: 'Émission et vérification',
            content: `Objectif : générer un jeton fiable et le contrôler à chaque requête.

1. Signer un jeton avec un secret ou une clé privée.
2. Vérifier la signature et la date d'expiration.
3. Rejeter un jeton invalide avec une réponse 401.`,
          },
          {
            title: 'Access token et refresh token',
            content: `Objectif : garder une session pratique sans affaiblir la sécurité.

1. Utiliser un access token de courte durée.
2. Stocker un refresh token haché côté serveur.
3. Renouveler l'accès et révoquer le refresh en cas de compromission.`,
          },
        ],
      },
      {
        title: 'Contrôle d\'accès',
        description:
          'Limiter l\'accès aux ressources selon le rôle et l\'identité.',
        lessons: [
          {
            title: 'Rôles et permissions',
            content: `Objectif : modéliser les autorisations de l'application.

1. Définir les rôles (admin, enseignant, apprenant).
2. Associer chaque route à un rôle autorisé.
3. Vérifier les permissions côté serveur, jamais uniquement côté client.`,
          },
          {
            title: 'Protection des routes',
            content: `Objectif : appliquer l'authentification aux bonnes routes.

1. Écrire un middleware d'authentification.
2. Placer les routes publiques avant le middleware.
3. Renvoyer 403 lorsqu'un utilisateur authentifié n'a pas le droit.`,
          },
          {
            title: 'Révoquer et rotation des jetons',
            content: `Objectif : reprendre le contrôle en cas de fuite de jeton.

1. Conserver l'identifiant de session avec le refresh token.
2. Détecter la réutilisation d'un refresh token déjà consommé.
3. Révoquer toutes les sessions d'un compte compromis.`,
          },
        ],
      },
    ],
  },

  'Architecture logicielle et Design Patterns': {
    description:
      'Principes SOLID, architecture en couches, repositories, services et patterns de conception appliqués.',
    modules: [
      {
        title: 'Principes de conception',
        description:
          'Poser des bases saines avant de choisir un pattern.',
        lessons: [
          {
            title: 'SOLID en pratique',
            content: `Objectif : appliquer les cinq principes SOLID sur du code réel.

1. Identifier une classe qui a trop de responsabilités.
2. Extraire une abstraction pour dépendre d'une interface.
3. Vérifier que chaque module peut évoluer sans casser les autres.`,
          },
          {
            title: 'Couplage et cohésion',
            content: `Objectif : réduire les dépendances inutiles entre les modules.

1. Mesurer le couplage entre deux composants.
2. Regrouper ce qui change ensemble pour augmenter la cohésion.
3. Passer par des contrats explicites plutôt que des détails d'implémentation.`,
          },
          {
            title: 'Séparation des responsabilités',
            content: `Objectif : attribuer un rôle clair à chaque partie du code.

1. Séparer le transport HTTP de la logique métier.
2. Isoler l'accès aux données dans une couche dédiée.
3. Éviter les contrôleurs qui contiennent toute l'application.`,
          },
        ],
      },
      {
        title: 'Architecture en couches',
        description:
          'Organiser controllers, services et repositories pour un projet maintenable.',
        lessons: [
          {
            title: 'Controllers, services et repositories',
            content: `Objectif : comprendre le rôle de chaque couche.

1. Le controller traduit la requête HTTP en appel métier.
2. Le service porte les règles métier et les décisions.
3. Le repository centralise les requêtes vers la base de données.`,
          },
          {
            title: 'Injection de dépendances',
            content: `Objectif : rendre les composants testables et remplaçables.

1. Dépendre d'une interface plutôt que d'une implémentation concrète.
2. Injecter les dépendances par le constructeur.
3. Remplacer une dépendance par un double de test.`,
          },
          {
            title: 'Gestion des erreurs métier',
            content: `Objectif : exprimer les erreurs de façon explicite et cohérente.

1. Créer des classes d'erreur dédiées (NotFound, Conflict).
2. Laisser la couche HTTP traduire l'erreur en code de statut.
3. Ne pas mélanger les messages techniques et les messages utilisateur.`,
          },
        ],
      },
      {
        title: 'Design Patterns utiles',
        description:
          'Appliquer les patterns qui résolvent les problèmes les plus fréquents.',
        lessons: [
          {
            title: 'Repository et Factory',
            content: `Objectif : centraliser l'accès aux données et la création d'objets.

1. Encapsuler les requêtes dans un repository.
2. Déplacer la logique de création complexe dans une factory.
3. Faciliter les tests en remplaçant l'implémentation réelle.`,
          },
          {
            title: 'Strategy et Adapter',
            content: `Objectif : faire varier un comportement sans modifier le code appelant.

1. Extraire plusieurs algorithmes derrière une même interface (Strategy).
2. Adapter une API externe au contrat interne de l'application (Adapter).
3. Choisir l'implémentation à l'exécution selon la configuration.`,
          },
          {
            title: 'Observer et événements',
            content: `Objectif : découpler les composants qui réagissent à un changement.

1. Publier un événement lorsqu'une action métier se produit.
2. Abonner plusieurs réactions indépendantes.
3. Éviter les dépendances directes entre l'émetteur et les abonnés.`,
          },
        ],
      },
    ],
  },

  'JavaScript moderne et ES2026': {
    description:
      'Maîtrisez JavaScript moderne, ses fonctionnalités et ses bonnes pratiques.',
    modules: [
      {
        title: 'Syntaxe moderne',
        description:
          'Écrire un JavaScript lisible avec les fonctionnalités récentes du langage.',
        lessons: [
          {
            title: 'let, const et portée',
            content: `Objectif : choisir la bonne déclaration et comprendre la portée.

1. Comparer var, let et const.
2. Identifier la portée de bloc et la portée de fonction.
3. Préférer const par défaut et let lorsque la valeur change.`,
          },
          {
            title: 'Fonctions fléchées et this',
            content: `Objectif : utiliser les fonctions fléchées au bon moment.

1. Comparer une fonction classique et une fonction fléchée.
2. Comprendre la différence de comportement de this.
3. Éviter les fonctions fléchées comme méthodes d'objet.`,
          },
          {
            title: 'Déstructuration et spread',
            content: `Objectif : extraire et combiner des données avec concision.

1. Déstructurer un objet et un tableau.
2. Utiliser le reste (...) pour regrouper des valeurs.
3. Créer une copie superficielle avec le spread.`,
          },
        ],
      },
      {
        title: 'Asynchrone et modules',
        description:
          'Gérer les opérations asynchrones et organiser le code en modules.',
        lessons: [
          {
            title: 'Promesses et async/await',
            content: `Objectif : écrire du code asynchrone lisible.

1. Créer et consommer une promesse.
2. Transformer une chaîne then en async/await.
3. Gérer les erreurs avec try/catch et Promise.all.`,
          },
          {
            title: 'Modules ES',
            content: `Objectif : découper l'application en fichiers réutilisables.

1. Exporter une valeur avec export.
2. Importer seulement ce qui est nécessaire.
3. Éviter les cycles d'imports entre modules.`,
          },
          {
            title: 'Erreurs asynchrones',
            content: `Objectif : ne pas laisser une erreur silencieuse bloquer l'application.

1. Envelopper les appels asynchrones dans try/catch.
2. Ajouter un catch aux promesses non attendues.
3. Journaliser suffisamment de contexte sans exposer de secrets.`,
          },
        ],
      },
      {
        title: 'Pratiques avancées',
        description:
          'Tirer parti des méthodes de tableau et des bonnes pratiques de performance.',
        lessons: [
          {
            title: 'Tableaux et méthodes fonctionnelles',
            content: `Objectif : transformer les données sans boucles manuelles.

1. Utiliser map, filter et reduce à bon escient.
2. Chaîner les opérations de façon lisible.
3. Éviter de modifier le tableau d'origine.`,
          },
          {
            title: 'Objets et immutabilité',
            content: `Objectif : limiter les effets de bord dans les mises à jour.

1. Copier un objet avant de le modifier.
2. Mettre à jour une propriété imbriquée sans mutation directe.
3. Comprendre les limites d'une copie superficielle.`,
          },
          {
            title: 'Performance et débogage',
            content: `Objectif : identifier les points lents et corriger avec méthode.

1. Mesurer avant d'optimiser avec les outils du navigateur.
2. Repérer les calculs répétés inutiles.
3. Déboguer avec le debugger et les points d'arrêt.`,
          },
        ],
      },
    ],
  },

  'React et développement frontend': {
    description:
      'Construisez des interfaces modernes avec React et TypeScript.',
    modules: [
      {
        title: 'Fondamentaux React',
        description:
          'Créer des composants, gérer les props et l\'état local.',
        lessons: [
          {
            title: 'Composants et JSX',
            content: `Objectif : écrire un premier composant React lisible.

1. Créer un composant fonction qui retourne du JSX.
2. Composer plusieurs composants dans une page.
3. Utiliser les accolades pour insérer des expressions JavaScript.`,
          },
          {
            title: 'Props et state',
            content: `Objectif : distinguer les données reçues des données internes.

1. Passer des props typées à un composant enfant.
2. Initialiser un état avec useState.
3. Mettre à jour l'état sans le modifier directement.`,
          },
          {
            title: 'Événements et formulaires',
            content: `Objectif : rendre une interface interactive.

1. Brancher un gestionnaire d'événement sur un bouton.
2. Contrôler la valeur d'un champ avec l'état.
3. Valider et soumettre un formulaire.`,
          },
        ],
      },
      {
        title: 'Hooks et logique',
        description:
          'Factoriser la logique avec les hooks et gérer les données asynchrones.',
        lessons: [
          {
            title: 'useState et useEffect',
            content: `Objectif : synchroniser l'interface avec des effets de bord.

1. Déclarer un état et le mettre à jour.
2. Lancer une action après le rendu avec useEffect.
3. Nettoyer un effet pour éviter les fuites.`,
          },
          {
            title: 'Hooks personnalisés',
            content: `Objectif : extraire une logique réutilisable.

1. Identifier une logique répétée dans plusieurs composants.
2. Créer un hook qui retourne données et fonctions.
3. Tester et réutiliser le hook sans dupliquer le code.`,
          },
          {
            title: 'Données asynchrones',
            content: `Objectif : charger et afficher des données distantes proprement.

1. Gérer les états de chargement et d'erreur.
2. Annuler une requête lorsqu'un composant est démonté.
3. Rafraîchir les données après une action utilisateur.`,
          },
        ],
      },
      {
        title: 'Application complète',
        description:
          'Assembler routage, état global et optimisation dans une application réelle.',
        lessons: [
          {
            title: 'Routage avec React Router',
            content: `Objectif : naviguer entre plusieurs pages sans rechargement.

1. Déclarer les routes principales.
2. Utiliser les paramètres d'URL pour afficher un détail.
3. Protéger une route selon le rôle de l'utilisateur.`,
          },
          {
            title: 'Context et état global',
            content: `Objectif : partager des données sans passer par toutes les props.

1. Créer un contexte pour l'authentification.
2. Fournir le contexte au niveau de l'application.
3. Consommer le contexte avec un hook dédié.`,
          },
          {
            title: 'Tests et optimisation',
            content: `Objectif : livrer une interface fiable et fluide.

1. Tester un composant avec ses interactions.
2. Éviter les rendus inutiles avec les listes de dépendances.
3. Mesurer les performances avant d'optimiser.`,
          },
        ],
      },
    ],
  },

  'API REST avec Express et TypeScript': {
    description:
      'Développez des API robustes avec Express et TypeScript.',
    modules: [
      {
        title: 'Concevoir une API REST',
        description:
          'Définir des ressources et des contrats clairs avant d\'écrire le code.',
        lessons: [
          {
            title: 'Ressources et verbes HTTP',
            content: `Objectif : modéliser une API autour des ressources.

1. Nommer les routes avec des noms au pluriel.
2. Associer GET, POST, PATCH et DELETE à la bonne action.
3. Éviter les verbes dans les URL (updateUser, deleteItem).`,
          },
          {
            title: 'Codes de statut',
            content: `Objectif : répondre avec le bon code HTTP.

1. Utiliser 200, 201 et 204 selon le résultat.
2. Distinguer 400, 401, 403 et 404.
3. Renvoyer 409 pour un conflit métier.`,
          },
          {
            title: 'Contrats et validation',
            content: `Objectif : garantir que les données échangées sont valides.

1. Documenter le corps attendu pour chaque route.
2. Valider les entrées avec un schéma.
3. Renvoyer des erreurs détaillées et stables.`,
          },
        ],
      },
      {
        title: 'Implémentation avec Express',
        description:
          'Construire des routes typées et connectées à la base de données.',
        lessons: [
          {
            title: 'Routage typé',
            content: `Objectif : écrire des contrôleurs et services typés.

1. Typer la requête et la réponse côté TypeScript.
2. Séparer le routage de la logique métier.
3. Réutiliser les schémas de validation.`,
          },
          {
            title: 'Middlewares',
            content: `Objectif : factoriser l'authentification et la validation.

1. Créer un middleware d'authentification.
2. Créer un middleware de validation par route.
3. Enchaîner les middlewares dans le bon ordre.`,
          },
          {
            title: 'Accès aux données',
            content: `Objectif : isoler les requêtes base dans une couche dédiée.

1. Créer un repository par entité.
2. Éviter les requêtes SQL directement dans les contrôleurs.
3. Gérer les erreurs de contrainte d'unicité.`,
          },
        ],
      },
      {
        title: 'Sécuriser et tester',
        description:
          'Protéger l\'API et vérifier son comportement automatiquement.',
        lessons: [
          {
            title: 'Authentification',
            content: `Objectif : protéger les routes sensibles.

1. Vérifier le jeton d'accès à chaque requête protégée.
2. Attacher l'identité de l'utilisateur à la requête.
3. Refuser l'accès sans révéler d'informations inutiles.`,
          },
          {
            title: 'Gestion des erreurs',
            content: `Objectif : centraliser la conversion des erreurs en réponses HTTP.

1. Créer des classes d'erreur métier.
2. Écrire un middleware d'erreur global.
3. Tester les réponses d'erreur principales.`,
          },
          {
            title: 'Tests d\'intégration',
            content: `Objectif : tester les routes de bout en bout.

1. Utiliser Supertest pour appeler l'application.
2. Préparer et nettoyer une base de données de test.
3. Couvrir les scénarios de succès et d'échec.`,
          },
        ],
      },
    ],
  },

  'Programmation orientée objet': {
    description:
      'Comprenez les classes, interfaces et principes de la programmation objet.',
    modules: [
      {
        title: 'Objets et classes',
        description:
          'Créer des objets cohérents et protéger leur état interne.',
        lessons: [
          {
            title: 'Classes et instances',
            content: `Objectif : créer et utiliser des objets à partir d'une classe.

1. Déclarer une classe avec un constructeur.
2. Créer plusieurs instances indépendantes.
3. Définir des méthodes qui manipulent l'état de l'instance.`,
          },
          {
            title: 'Encapsulation',
            content: `Objectif : protéger les données internes d'un objet.

1. Rendre les propriétés sensibles privées.
2. Exposer des méthodes de lecture et de modification contrôlées.
3. Empêcher les états incohérents.`,
          },
          {
            title: 'Héritage',
            content: `Objectif : réutiliser un comportement commun sans duplication.

1. Créer une classe de base avec le comportement commun.
2. Étendre la classe dans une sous-classe.
3. Surcharger une méthode lorsque le comportement diffère.`,
          },
        ],
      },
      {
        title: 'Abstraction et polymorphisme',
        description:
          'Concevoir des contrats et faire varier les implémentations.',
        lessons: [
          {
            title: 'Interfaces et classes abstraites',
            content: `Objectif : définir un contrat commun à plusieurs classes.

1. Déclarer une interface avec les méthodes attendues.
2. Implémenter l'interface dans plusieurs classes.
3. Choisir entre interface et classe abstraite selon le besoin.`,
          },
          {
            title: 'Polymorphisme',
            content: `Objectif : traiter des objets différents de façon uniforme.

1. Appeler une méthode commune sans connaître le type exact.
2. Remplacer une implémentation sans modifier l'appelant.
3. Éviter les conditions en cascade sur le type.`,
          },
          {
            title: 'Composition',
            content: `Objectif : construire des objets complexes en assemblant des objets simples.

1. Préférer la composition à l'héritage profond.
2. Dépendre d'interfaces plutôt que de classes concrètes.
3. Faciliter les tests en injectant des collaborateurs.`,
          },
        ],
      },
      {
        title: 'Bonnes pratiques',
        description:
          'Appliquer SOLID et les patterns courants dans un projet objet.',
        lessons: [
          {
            title: 'SOLID',
            content: `Objectif : relier chaque principe à un problème concret.

1. Repérer une classe avec plusieurs raisons de changer.
2. Ouvrir une extension sans modifier le code existant.
3. Dépendre d'abstractions plutôt que d'implémentations.`,
          },
          {
            title: 'Design patterns courants',
            content: `Objectif : reconnaître les patterns adaptés aux situations fréquentes.

1. Utiliser Factory pour centraliser la création.
2. Utiliser Strategy pour varier un algorithme.
3. Utiliser Repository pour isoler la persistance.`,
          },
          {
            title: 'Refactoring',
            content: `Objectif : améliorer la conception sans changer le comportement.

1. S'appuyer sur des tests avant de refactorer.
2. Extraire des méthodes et des classes trop longues.
3. Renommer pour révéler l'intention du code.`,
          },
        ],
      },
    ],
  },

  'Déploiement et DevOps': {
    description:
      'Découvrez les outils et pratiques de déploiement des applications.',
    modules: [
      {
        title: 'Préparer le déploiement',
        description:
          'Construire un artefact fiable et configurable.',
        lessons: [
          {
            title: 'Build et artefacts',
            content: `Objectif : produire une version prête à exécuter.

1. Lancer le build et vérifier le dossier de sortie.
2. Exclure les fichiers de développement de l'artefact.
3. Versionner les livraisons pour pouvoir revenir en arrière.`,
          },
          {
            title: 'Variables d\'environnement',
            content: `Objectif : adapter l'application à chaque environnement.

1. Séparer les secrets du code source.
2. Valider les variables obligatoires au démarrage.
3. Documenter les variables dans un fichier exemple.`,
          },
          {
            title: 'Configuration par environnement',
            content: `Objectif : éviter les erreurs entre développement et production.

1. Définir les URLs et ports par environnement.
2. Désactiver les outils de debug en production.
3. Tester la configuration avant la mise en ligne.`,
          },
        ],
      },
      {
        title: 'Conteneurs et CI/CD',
        description:
          'Automatiser la construction et la livraison de l\'application.',
        lessons: [
          {
            title: 'Docker',
            content: `Objectif : empaqueter l'application avec ses dépendances.

1. Écrire un Dockerfile minimal.
2. Construire et exécuter l'image localement.
3. Utiliser docker-compose pour la base de données.`,
          },
          {
            title: 'Pipelines CI/CD',
            content: `Objectif : automatiser les vérifications et le déploiement.

1. Déclencher le pipeline à chaque push.
2. Exécuter l'installation, les tests et le build.
3. Déployer uniquement si toutes les étapes réussissent.`,
          },
          {
            title: 'Tests automatiques',
            content: `Objectif : bloquer une livraison défectueuse.

1. Lancer les tests unitaires et d'intégration.
2. Vérifier le typage et le lint.
3. Conserver les rapports pour diagnostiquer les échecs.`,
          },
        ],
      },
      {
        title: 'Exploitation',
        description:
          'Surveiller, sauvegarder et maintenir l\'application en production.',
        lessons: [
          {
            title: 'Logs et supervision',
            content: `Objectif : détecter un problème avant les utilisateurs.

1. Émettre des logs structurés et exploitables.
2. Suivre les erreurs et les temps de réponse.
3. Configurer une alerte sur les indicateurs critiques.`,
          },
          {
            title: 'Sauvegardes',
            content: `Objectif : pouvoir restaurer le service après un incident.

1. Sauvegarder la base de données régulièrement.
2. Chiffrer et stocker les sauvegardes hors du serveur.
3. Tester une restauration complète.`,
          },
          {
            title: 'Mises à jour sans coupure',
            content: `Objectif : déployer une nouvelle version en limitant l'impact.

1. Préparer une procédure de retour arrière.
2. Déployer progressivement si possible.
3. Vérifier les indicateurs après la mise à jour.`,
          },
        ],
      },
    ],
  },

  'Tests automatisés avec Vitest': {
    description:
      'Apprenez à tester efficacement vos applications TypeScript.',
    modules: [
      {
        title: 'Fondamentaux des tests',
        description:
          'Écrire des tests clairs et obtenir un retour rapide.',
        lessons: [
          {
            title: 'Pourquoi tester',
            content: `Objectif : comprendre la valeur d'une suite de tests.

1. Prévenir les régressions lors des modifications.
2. Documenter le comportement attendu du code.
3. Gagner en confiance lors des refactorings.`,
          },
          {
            title: 'Premier test avec Vitest',
            content: `Objectif : exécuter un test et lire son résultat.

1. Installer et configurer Vitest.
2. Écrire un test avec describe et it.
3. Lancer les tests en mode watch.`,
          },
          {
            title: 'Assertions et matchers',
            content: `Objectif : vérifier précisément le résultat attendu.

1. Utiliser toBe et toEqual à bon escient.
2. Tester les exceptions avec toThrow.
3. Éviter les assertions trop larges ou fragiles.`,
          },
        ],
      },
      {
        title: 'Tester la logique',
        description:
          'Isoler les unités de code et contrôler leurs dépendances.',
        lessons: [
          {
            title: 'Tests unitaires',
            content: `Objectif : tester une fonction ou un service en isolation.

1. Identifier les cas normaux et les cas limites.
2. Préparer les données de test minimales.
3. Vérifier une seule responsabilité par test.`,
          },
          {
            title: 'Mocks et spies',
            content: `Objectif : remplacer les dépendances externes par des doubles.

1. Créer un mock pour un repository.
2. Vérifier qu'une méthode a été appelée avec les bons arguments.
3. Ne pas mocker ce qui peut être testé réellement.`,
          },
          {
            title: 'Tests asynchrones',
            content: `Objectif : tester du code qui attend une promesse.

1. Marquer le test comme asynchrone.
2. Attendre le résultat avec await.
3. Tester les cas de rejet.`,
          },
        ],
      },
      {
        title: 'Tests d\'intégration',
        description:
          'Vérifier plusieurs couches ensemble sur des scénarios réalistes.',
        lessons: [
          {
            title: 'Tester une API',
            content: `Objectif : appeler les routes comme un vrai client.

1. Démarrer l'application dans le test.
2. Envoyer une requête HTTP et inspecter la réponse.
3. Tester les codes de statut et le corps JSON.`,
          },
          {
            title: 'Base de données de test',
            content: `Objectif : garder des tests isolés et reproductibles.

1. Utiliser une base dédiée aux tests.
2. Nettoyer les données entre les tests.
3. Ne jamais exécuter les tests sur la base de production.`,
          },
          {
            title: 'Couverture et CI',
            content: `Objectif : mesurer et automatiser la qualité des tests.

1. Lire un rapport de couverture sans en faire un objectif aveugle.
2. Intégrer les tests au pipeline CI.
3. Corriger en priorité les chemins critiques non couverts.`,
          },
        ],
      },
    ],
  },

  'Introduction à Vue JS': {
    description:
      'Découvrez Vue.js, sa réactivité et la création d\'interfaces composables.',
    modules: [
      {
        title: 'Découverte de Vue',
        description:
          'Comprendre le fonctionnement de base de Vue et ses templates.',
        lessons: [
          {
            title: 'Pourquoi Vue JS',
            content: `Objectif : situer Vue.js et son approche progressive.

1. Installer Vue avec Vite.
2. Créer et afficher une application minimale.
3. Comprendre la progression possible du CDN à l'application complète.`,
          },
          {
            title: 'Instance et template',
            content: `Objectif : relier les données du composant à l'affichage.

1. Déclarer les données réactives du composant.
2. Afficher une valeur avec l'interpolation.
3. Modifier une donnée et observer la mise à jour automatique.`,
          },
          {
            title: 'Directives essentielles',
            content: `Objectif : piloter le rendu avec les directives de Vue.

1. Afficher conditionnellement avec v-if et v-show.
2. Parcourir une liste avec v-for.
3. Écouter un événement avec v-on.`,
          },
        ],
      },
      {
        title: 'Réactivité et composants',
        description:
          'Créer des composants réutilisables qui communiquent entre eux.',
        lessons: [
          {
            title: 'Données réactives',
            content: `Objectif : maîtriser ref et reactive.

1. Créer une donnée réactive avec ref.
2. Regrouper un état complexe avec reactive.
3. Accéder et modifier les valeurs dans le script et le template.`,
          },
          {
            title: 'Props et événements',
            content: `Objectif : faire communiquer un parent et un enfant.

1. Passer des props typées à un composant enfant.
2. Émettre un événement depuis l'enfant.
3. Écouter l'événement dans le composant parent.`,
          },
          {
            title: 'Composants réutilisables',
            content: `Objectif : concevoir des composants faciles à réutiliser.

1. Isoler un composant avec une responsabilité claire.
2. Fournir des slots pour personnaliser le contenu.
3. Documenter les props et les événements.`,
          },
        ],
      },
      {
        title: 'Application Vue',
        description:
          'Assembler routage, état partagé et appels API dans une application réelle.',
        lessons: [
          {
            title: 'Routage avec Vue Router',
            content: `Objectif : naviguer entre les pages d'une application Vue.

1. Configurer les routes principales.
2. Récupérer un paramètre d'URL dans un composant.
3. Protéger une page selon l'état de connexion.`,
          },
          {
            title: 'Gestion d\'état',
            content: `Objectif : partager l'état sans le dupliquer.

1. Identifier les données partagées entre plusieurs pages.
2. Créer un store simple avec Pinia.
3. Lire et modifier le store depuis un composant.`,
          },
          {
            title: 'Appels API et formulaires',
            content: `Objectif : connecter l'interface à une API.

1. Charger des données au montage du composant.
2. Gérer les états de chargement et d'erreur.
3. Soumettre un formulaire et rafraîchir l'affichage.`,
          },
        ],
      },
    ],
  },
}

async function upsertCourseContent(sequelize, courseId, curriculum, now, transaction) {
  const [existingModules] = await sequelize.query(
    `SELECT id, title, position
     FROM course_modules
     WHERE course_id = ?
     ORDER BY position, created_at`,
    { replacements: [courseId], transaction },
  )

  for (let index = 0; index < curriculum.modules.length; index += 1) {
    const moduleDefinition = curriculum.modules[index]
    const position = index + 1
    const existing = existingModules[index]

    if (existing) {
      await sequelize.query(
        `UPDATE course_modules
         SET title = ?, description = ?, position = ?, updated_at = ?
         WHERE id = ?`,
        {
          replacements: [
            moduleDefinition.title,
            moduleDefinition.description,
            position,
            now,
            existing.id,
          ],
          transaction,
        },
      )
    } else {
      await sequelize.query(
        `INSERT INTO course_modules
           (id, course_id, title, description, position, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        {
          replacements: [
            randomUUID(),
            courseId,
            moduleDefinition.title,
            moduleDefinition.description,
            position,
            now,
            now,
          ],
          transaction,
        },
      )
    }
  }

  const [modules] = await sequelize.query(
    `SELECT id, title, position
     FROM course_modules
     WHERE course_id = ?
     ORDER BY position, created_at`,
    { replacements: [courseId], transaction },
  )

  for (let moduleIndex = 0; moduleIndex < curriculum.modules.length; moduleIndex += 1) {
    const moduleDefinition = curriculum.modules[moduleIndex]
    const module = modules[moduleIndex]

    if (!module) continue

    const [existingLessons] = await sequelize.query(
      `SELECT id, title, position
       FROM lessons
       WHERE module_id = ? AND deleted_at IS NULL
       ORDER BY position, created_at`,
      { replacements: [module.id], transaction },
    )

    for (let lessonIndex = 0; lessonIndex < moduleDefinition.lessons.length; lessonIndex += 1) {
      const lessonDefinition = moduleDefinition.lessons[lessonIndex]
      const position = lessonIndex + 1
      const existing = existingLessons[lessonIndex]

      if (existing) {
        await sequelize.query(
          `UPDATE lessons
           SET title = ?, content = ?, position = ?, deleted_at = NULL, updated_at = ?
           WHERE id = ?`,
          {
            replacements: [
              lessonDefinition.title,
              lessonDefinition.content,
              position,
              now,
              existing.id,
            ],
            transaction,
          },
        )
      } else {
        await sequelize.query(
          `INSERT INTO lessons
             (id, module_id, title, content, position, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          {
            replacements: [
              randomUUID(),
              module.id,
              lessonDefinition.title,
              lessonDefinition.content,
              position,
              now,
              now,
            ],
            transaction,
          },
        )
      }
    }

    const lessonCount = moduleDefinition.lessons.length

    await sequelize.query(
      `UPDATE lessons
       SET deleted_at = ?, updated_at = ?
       WHERE module_id = ? AND deleted_at IS NULL AND position > ?`,
      {
        replacements: [now, now, module.id, lessonCount],
        transaction,
      },
    )
  }
}

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize

    await sequelize.transaction(async (transaction) => {
      const now = new Date()

      for (const [title, curriculum] of Object.entries(curricula)) {
        const [courses] = await sequelize.query(
          'SELECT id, description FROM courses WHERE title = ? LIMIT 1',
          { replacements: [title], transaction },
        )

        if (courses.length === 0) {
          continue
        }

        const course = courses[0]

        if (curriculum.description && course.description !== curriculum.description) {
          await sequelize.query(
            'UPDATE courses SET description = ?, updated_at = ? WHERE id = ?',
            {
              replacements: [curriculum.description, now, course.id],
              transaction,
            },
          )
        }

        await upsertCourseContent(
          sequelize,
          course.id,
          curriculum,
          now,
          transaction,
        )

        console.log(`Contenu corrigé pour le cours « ${title} ».`)
      }
    })
  },

  async down() {
    throw new Error(
      'Suppression automatique désactivée : ce seeder corrige le contenu existant.',
    )
  },
}
