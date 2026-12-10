'use strict'

const { randomUUID } = require('node:crypto')

const courseCareerFields = {
  'Développement Web avec HTML, CSS et JavaScript': {
    technologies: ['HTML', 'CSS', 'JavaScript'],
    skills: [
      'Structurer une page en HTML sémantique',
      'Mettre en page avec CSS',
      'Ajouter des interactions en JavaScript',
    ],
    objectives: [
      'Comprendre le fonctionnement du web.',
      'Créer ses premières pages web complètes.',
    ],
    prerequisites: ['Aucun prérequis.'],
  },
  PHP: {
    technologies: ['PHP', 'SQL'],
    skills: [
      'Écrire du PHP procédural et orienté objet',
      'Connecter PHP à une base MySQL',
      'Sécuriser les formulaires',
    ],
    objectives: [
      'Comprendre le modèle serveur de PHP.',
      'Développer une application web en PHP.',
    ],
    prerequisites: ['Bases de HTML et de programmation.'],
  },
  Python: {
    technologies: ['Python', 'SQL', 'MySQL'],
    skills: [
      'Écrire du Python idiomatique',
      'Manipuler des données',
      'Créer une petite API avec Python',
    ],
    objectives: [
      'Apprendre les fondamentaux de Python.',
      'Automatiser des tâches et manipuler des données.',
    ],
    prerequisites: ['Aucun prérequis technique majeur.'],
  },
  'Introduction à Laravel': {
    technologies: ['PHP', 'Laravel', 'MySQL'],
    skills: [
      'Créer des routes et contrôleurs Laravel',
      'Utiliser Eloquent et les migrations',
      'Construire une application MVC',
    ],
    objectives: [
      'Découvrir le framework Laravel.',
      'Développer une application PHP structurée.',
    ],
    prerequisites: ['Bases de PHP et de SQL.'],
  },
  'Introduction à Vue JS': {
    technologies: ['Vue', 'JavaScript', 'HTML', 'CSS'],
    skills: [
      'Créer des composants Vue',
      'Gérer l’état et les événements',
      'Structurer une application Vue',
    ],
    objectives: [
      'Découvrir le framework Vue.js.',
      'Construire une interface réactive.',
    ],
    prerequisites: ['Bases de JavaScript, HTML et CSS.'],
  },
  'Introduction à la programmation avec Dart': {
    technologies: ['Dart', 'Flutter'],
    skills: [
      'Comprendre les variables et les structures de contrôle',
      'Écrire des fonctions et des classes',
      'Résoudre des problèmes simples',
    ],
    objectives: [
      'Découvrir les bases de la programmation.',
      'Préparer l’apprentissage d’un framework mobile.',
    ],
    prerequisites: ['Aucun prérequis.'],
  },
  'JavaScript moderne et ES2026': {
    technologies: ['JavaScript', 'HTML', 'CSS'],
    skills: [
      'Manipuler le DOM et les événements',
      'Utiliser les modules ES et les promesses',
      'Écrire du JavaScript moderne et lisible',
    ],
    objectives: [
      'Maîtriser la syntaxe moderne de JavaScript.',
      'Comprendre l’asynchronisme et la gestion des erreurs.',
    ],
    prerequisites: ['Savoir utiliser un navigateur et un éditeur de code.'],
  },
  'Introduction à TypeScript': {
    technologies: ['TypeScript', 'JavaScript'],
    skills: [
      'Typer des variables et des fonctions',
      'Concevoir des interfaces et des génériques',
      'Configurer un projet TypeScript',
    ],
    objectives: [
      'Comprendre le système de types de TypeScript.',
      'Sécuriser du code JavaScript existant avec des types.',
    ],
    prerequisites: ['Bases de JavaScript moderne.'],
  },
  'React et développement frontend': {
    technologies: ['React', 'JavaScript', 'HTML', 'CSS'],
    skills: [
      'Créer des composants React réutilisables',
      'Gérer l’état et les effets',
      'Structurer une application frontend',
    ],
    objectives: [
      'Construire des interfaces utilisateur avec React.',
      'Organiser un projet frontend maintenable.',
    ],
    prerequisites: [
      'Bases de JavaScript.',
      'Bonnes connaissances en HTML et CSS.',
    ],
  },
  'Bases de données SQL et MySQL': {
    technologies: ['SQL', 'MySQL'],
    skills: [
      'Concevoir un schéma relationnel',
      'Écrire des requêtes SQL et des jointures',
      'Indexer et optimiser une base',
    ],
    objectives: [
      'Comprendre la modélisation relationnelle.',
      'Interroger et administrer une base MySQL.',
    ],
    prerequisites: ['Aucun prérequis technique majeur.'],
  },
  'Développement Web avec Node.js et Express': {
    technologies: ['Node.js', 'JavaScript', 'TypeScript'],
    skills: [
      'Créer un serveur HTTP avec Node.js',
      'Construire des routes avec Express',
      'Organiser une API en couches',
    ],
    objectives: [
      'Comprendre le modèle événementiel de Node.js.',
      'Développer une API REST structurée.',
    ],
    prerequisites: ['Bases de JavaScript.', 'Notions de HTTP.'],
  },
  'API REST avec Express et TypeScript': {
    technologies: ['Node.js', 'Express', 'TypeScript', 'SQL'],
    skills: [
      'Concevoir des endpoints REST',
      'Valider les données entrantes',
      'Connecter une API à une base SQL',
    ],
    objectives: [
      'Construire une API REST typée et testée.',
      'Appliquer les bonnes pratiques de sécurité basique.',
    ],
    prerequisites: [
      'Développement Web avec Node.js et Express.',
      'Bases de données SQL et MySQL.',
    ],
  },
  'Sécurité et authentification JWT': {
    technologies: ['Node.js', 'JavaScript', 'SQL'],
    skills: [
      'Mettre en place une authentification par JWT',
      'Gérer les refresh tokens',
      'Contrôler les accès par rôle',
    ],
    objectives: [
      'Sécuriser une API Node.js.',
      'Comprendre les flux d’authentification modernes.',
    ],
    prerequisites: ['API REST avec Express et TypeScript.'],
  },
  'Architecture logicielle et Design Patterns': {
    technologies: ['TypeScript', 'Node.js'],
    skills: [
      'Appliquer les principes SOLID',
      'Structurer une application en couches',
      'Choisir un design pattern adapté',
    ],
    objectives: [
      'Concevoir une architecture maintenable.',
      'Réduire le couplage et augmenter la testabilité.',
    ],
    prerequisites: ['Expérience de projet backend ou full stack.'],
  },
  'Programmation orientée objet': {
    technologies: ['JavaScript', 'TypeScript'],
    skills: [
      'Modéliser avec des classes et interfaces',
      'Appliquer l’héritage et la composition',
      'Comprendre l’encapsulation',
    ],
    objectives: [
      'Comprendre les fondamentaux de la POO.',
      'Appliquer la POO à des projets concrets.',
    ],
    prerequisites: ['Bases de JavaScript.'],
  },
  'Tests automatisés avec Vitest': {
    technologies: ['JavaScript', 'TypeScript', 'Node.js'],
    skills: [
      'Écrire des tests unitaires',
      'Isoler les dépendances avec des mocks',
      'Mesurer la couverture de code',
    ],
    objectives: [
      'Mettre en place une stratégie de tests.',
      'Fiabiliser les livraisons de code.',
    ],
    prerequisites: ['Bases de JavaScript ou TypeScript.'],
  },
  'Déploiement et DevOps': {
    technologies: ['Node.js', 'SQL', 'Docker'],
    skills: [
      'Automatiser un déploiement',
      'Configurer des variables d’environnement',
      'Surveiller une application en production',
    ],
    objectives: [
      'Comprendre le cycle de livraison logicielle.',
      'Déployer une application web de bout en bout.',
    ],
    prerequisites: [
      'Avoir déjà développé une application web.',
      'Comprendre les bases d’un serveur Linux.',
    ],
  },
}

const frontendCourseTitles = [
  'Développement Web avec HTML, CSS et JavaScript',
  'JavaScript moderne et ES2026',
  'Introduction à TypeScript',
  'Introduction à Vue JS',
  'React et développement frontend',
  'Tests automatisés avec Vitest',
]

const backendCourseTitles = [
  'Bases de données SQL et MySQL',
  'Programmation orientée objet',
  'Python',
  'PHP',
  'Introduction à Laravel',
  'Développement Web avec Node.js et Express',
  'API REST avec Express et TypeScript',
  'Architecture logicielle et Design Patterns',
]

const learningPaths = [
  {
    slug: 'frontend',
    position: 1,
    title: 'Frontend Developer',
    description:
      'Devenez développeur frontend capable de construire des interfaces web modernes, accessibles et performantes.',
    prerequisites: [
      'Aucune expérience professionnelle requise.',
      'Un ordinateur et une connexion internet.',
      'De la curiosité et de la régularité.',
    ],
    skills: [
      'Intégrer des interfaces en HTML et CSS.',
      'Développer des interactions avec JavaScript et TypeScript.',
      'Construire des applications avec React et Next.js.',
      'Tester et livrer une interface de qualité.',
    ],
    objectives: [
      'Maîtriser les fondamentaux du développement frontend.',
      'Créer des interfaces modernes avec React et Next.js.',
      'Être autonome sur un projet frontend complet.',
    ],
    technologies: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js'],
    courseTitles: frontendCourseTitles,
  },
  {
    slug: 'backend',
    position: 2,
    title: 'Backend Developer',
    description:
      'Apprenez à concevoir des API robustes, sécurisées et connectées à des bases de données.',
    prerequisites: [
      'Bases de programmation recommandées.',
      'Notions de ligne de commande appréciées.',
    ],
    skills: [
      'Concevoir et exposer une API REST.',
      'Développer des services backend avec Node.js, Express, Python ou PHP.',
      'Modéliser et interroger des bases MySQL et PostgreSQL.',
      'Sécuriser et structurer une application serveur.',
    ],
    objectives: [
      'Devenir autonome sur le développement backend.',
      'Concevoir et exploiter une API en production.',
      'Maîtriser les bases de données relationnelles.',
    ],
    technologies: ['Node.js', 'Express', 'Python', 'PHP', 'API REST', 'MySQL', 'PostgreSQL'],
    courseTitles: backendCourseTitles,
  },
  {
    slug: 'fullstack',
    position: 3,
    title: 'Full Stack Developer',
    description:
      'Combinez le frontend et le backend pour livrer des applications web complètes, de la base de données au déploiement.',
    prerequisites: [
      'Aucun diplôme technique requis.',
      'Une forte motivation pour apprendre le web.',
      'Un ordinateur et une connexion internet.',
    ],
    skills: [
      'Développer une interface frontend complète.',
      'Construire une API backend et gérer les bases de données.',
      'Tester une application de bout en bout.',
      'Déployer une application web en production.',
    ],
    objectives: [
      'Maîtriser la chaîne complète d’une application web.',
      'Être capable de mener un projet full stack de A à Z.',
      'Livrer un produit testé et déployé.',
    ],
    technologies: [
      'Frontend',
      'Backend',
      'Bases de données',
      'Tests',
      'Déploiement',
    ],
    courseTitles: [
      ...new Set([...frontendCourseTitles, ...backendCourseTitles]),
    ],
  },
  {
    slug: 'mobile',
    position: 4,
    title: 'Mobile Developer',
    description:
      'Apprenez à créer des applications mobiles performantes avec Dart et l’écosystème Flutter.',
    prerequisites: [
      'Aucune expérience mobile requise.',
      'Bases de programmation recommandées.',
      'Un ordinateur capable de faire tourner un émulateur.',
    ],
    skills: [
      'Maîtriser les fondamentaux de Dart.',
      'Modéliser des données et écrire du code orienté objet.',
      'Construire des applications mobiles robustes.',
    ],
    objectives: [
      'Comprendre les bases du développement mobile.',
      'Être à l’aise avec le langage Dart.',
      'Préparer la création d’applications Flutter.',
    ],
    technologies: ['Dart', 'Flutter'],
    courseTitles: [
      'Introduction à la programmation avec Dart',
      'Développement avancé avec Dart et Flutter',
    ],
  },
]

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize

    await sequelize.transaction(async (transaction) => {
      const now = new Date()

      // 1. Enrichir les cours avec technologies, compétences et objectifs.
      for (const [title, fields] of Object.entries(courseCareerFields)) {
        await sequelize.query(
          `UPDATE courses
           SET technologies = ?,
               skills = ?,
               objectives = ?,
               prerequisites = ?,
               updated_at = ?
           WHERE title = ?`,
          {
            replacements: [
              JSON.stringify(fields.technologies),
              JSON.stringify(fields.skills),
              JSON.stringify(fields.objectives),
              JSON.stringify(fields.prerequisites),
              now,
              title,
            ],
            transaction,
          },
        )
      }

      // 2. Créer ou mettre à jour les trois parcours métiers.
      for (const path of learningPaths) {
        const [existing] = await sequelize.query(
          'SELECT id FROM learning_paths WHERE slug = ? LIMIT 1',
          {
            replacements: [path.slug],
            transaction,
          },
        )

        const values = {
          title: path.title,
          description: path.description,
          prerequisites: JSON.stringify(path.prerequisites),
          skills: JSON.stringify(path.skills),
          objectives: JSON.stringify(path.objectives),
          technologies: JSON.stringify(path.technologies),
          position: path.position,
          updated_at: now,
        }

        let learningPathId = existing[0]?.id

        if (learningPathId) {
          const assignments = Object.keys(values)
            .map((column) => `${column} = ?`)
            .join(', ')

          await sequelize.query(
            `UPDATE learning_paths SET ${assignments} WHERE id = ?`,
            {
              replacements: [...Object.values(values), learningPathId],
              transaction,
            },
          )
        } else {
          learningPathId = randomUUID()

          await queryInterface.bulkInsert(
            'learning_paths',
            [
              {
                id: learningPathId,
                slug: path.slug,
                ...values,
                created_at: now,
              },
            ],
            { transaction },
          )
        }

        // 3. Associer les cours au parcours dans un ordre pédagogique.
        const [courses] = await sequelize.query(
          'SELECT id, title FROM courses',
          { transaction },
        )

        const courseIdByTitle = new Map(
          courses.map((course) => [course.title, course.id]),
        )

        await sequelize.query(
          'DELETE FROM learning_path_courses WHERE learning_path_id = ?',
          {
            replacements: [learningPathId],
            transaction,
          },
        )

        const rows = path.courseTitles
          .map((title, index) => {
            const courseId = courseIdByTitle.get(title)

            if (!courseId) return null

            return {
              id: randomUUID(),
              learning_path_id: learningPathId,
              course_id: courseId,
              position: index + 1,
              is_required: true,
              created_at: now,
              updated_at: now,
            }
          })
          .filter(Boolean)

        if (rows.length > 0) {
          await queryInterface.bulkInsert(
            'learning_path_courses',
            rows,
            { transaction },
          )
        }

        console.log(
          `Parcours « ${path.title} » prêt avec ${rows.length} cours.`,
        )
      }
    })
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('learning_path_courses', null, {})
    await queryInterface.bulkDelete('learning_paths', null, {})
  },
}
