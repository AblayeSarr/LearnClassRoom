
'use strict'

const bcrypt = require('bcryptjs')
const { randomUUID } = require('node:crypto')

const PASSWORD = 'Password123!'

const targetUsers = [
  {
    name: 'Administrateur Démo 2',
    email: 'admin2@cours-alygne.test',
    role: 'admin',
  },

  {
    name: 'Enseignant Démo 3',
    email: 'teacher3@cours-alygne.test',
    role: 'teacher',
  },
  {
    name: 'Enseignant Démo 4',
    email: 'teacher4@cours-alygne.test',
    role: 'teacher',
  },
  {
    name: 'Enseignant Démo 5',
    email: 'teacher5@cours-alygne.test',
    role: 'teacher',
  },

  ...Array.from({ length: 12 }, (_, index) => ({
    name: `Apprenant Démo ${index + 2}`,
    email: `learner${index + 2}@cours-alygne.test`,
    role: 'learner',
  })),
]

const existingCourseTargets = {
  'Introduction à TypeScript': {
    status: 'published',
    level: 'beginner',
  },

  'Développement Web avec Node.js et Express': {
    status: 'draft',
    level: 'intermediate',
  },

  'Développement Web avecNode.js et Express': {
    status: 'draft',
    level: 'intermediate',
  },

  'Bases de données SQL et MySQL': {
    status: 'published',
    level: 'beginner',
  },

  'Sécurité et authentification JWT': {
    status: 'draft',
    level: 'advanced',
  },

  'Architecture logicielle et Design Patterns': {
    status: 'published',
    level: 'advanced',
  },

  'Formation Node.js et TypeScript': {
    status: 'draft',
    level: 'intermediate',
  },
}

const newCourseDefinitions = [
  {
    title: 'JavaScript moderne et ES2026',
    description:
      'Maîtrisez JavaScript moderne, ses fonctionnalités et ses bonnes pratiques.',
    status: 'published',
    level: 'beginner',
  },
  {
    title: 'React et développement frontend',
    description:
      'Construisez des interfaces modernes avec React et TypeScript.',
    status: 'published',
    level: 'intermediate',
  },
  {
    title: 'API REST avec Express et TypeScript',
    description:
      'Développez des API robustes avec Express et TypeScript.',
    status: 'published',
    level: 'intermediate',
  },
  {
    title: 'Programmation orientée objet',
    description:
      'Comprenez les classes, interfaces et principes de la programmation objet.',
    status: 'published',
    level: 'beginner',
  },
  {
    title: 'Déploiement et DevOps',
    description:
      'Découvrez les outils et pratiques de déploiement des applications.',
    status: 'archived',
    level: 'advanced',
  },
  {
    title: 'Tests automatisés avec Vitest',
    description:
      'Apprenez à tester efficacement vos applications TypeScript.',
    status: 'archived',
    level: 'advanced',
  },
]

const moduleNames = [
  'Fondamentaux',
  'Mise en pratique',
  'Approfondissement',
]

const lessonDescriptions = [
  'Découverte des notions essentielles et des concepts fondamentaux.',
  'Mise en application des connaissances avec des exemples pratiques.',
  'Exercices de synthèse et validation des acquis.',
]

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize

    await sequelize.transaction(async transaction => {
      const now = new Date()

      // 1. Créer les utilisateurs manquants.

      const [existingUsers] = await sequelize.query(
        'SELECT id, name, email, role FROM users',
        { transaction },
      )

      const existingEmails = new Set(
        existingUsers.map(user => user.email),
      )

      const usersToInsert = targetUsers
        .filter(user => !existingEmails.has(user.email))
        .map(user => ({
          id: randomUUID(),
          ...user,
          password_hash: null,
          is_active: true,
          email_verified_at: now,
          auth_version: 1,
          failed_login_attempts: 0,
          locked_until: null,
          last_login_at: null,
          password_changed_at: null,
          created_at: now,
          updated_at: now,
        }))

      if (usersToInsert.length > 0) {
        const passwordHash = await bcrypt.hash(PASSWORD, 12)

        for (const user of usersToInsert) {
          user.password_hash = passwordHash
        }

        await queryInterface.bulkInsert(
          'users',
          usersToInsert,
          { transaction },
        )
      }

      const [users] = await sequelize.query(
        'SELECT id, email, role FROM users ORDER BY email',
        { transaction },
      )

      const admins = users.filter(user => user.role === 'admin')
      const teachers = users.filter(user => user.role === 'teacher')
      const learners = users.filter(user => user.role === 'learner')

      if (
        admins.length !== 2 ||
        teachers.length !== 5 ||
        learners.length !== 15
      ) {
        throw new Error(
          'La répartition attendue est de 2 administrateurs, 5 enseignants et 15 apprenants. Vérifiez les comptes existants.',
        )
      }

      // 2. Créer les six nouveaux cours manquants.

      const [existingCourses] = await sequelize.query(
        'SELECT id, title, status, level, creator_id FROM courses',
        { transaction },
      )

      if (existingCourses.length > 12) {
        throw new Error(
          'Plus de 12 cours existent déjà. Aucune suppression automatique ne sera effectuée.',
        )
      }

      const existingTitles = new Set(
        existingCourses.map(course => course.title),
      )

      const coursesToInsert = newCourseDefinitions
        .filter(course => !existingTitles.has(course.title))
        .map((course, index) => ({
          id: randomUUID(),
          ...course,
          published_at:
            course.status === 'published' ? now : null,
          creator_id: teachers[index % teachers.length].id,
          created_at: now,
          updated_at: now,
        }))

      if (coursesToInsert.length > 0) {
        await queryInterface.bulkInsert(
          'courses',
          coursesToInsert,
          { transaction },
        )
      }

      const [courses] = await sequelize.query(
        'SELECT id, title, status, level, creator_id FROM courses',
        { transaction },
      )

      if (courses.length !== 12) {
        throw new Error(
          `12 cours sont attendus, mais ${courses.length} ont été trouvés.`,
        )
      }

      // 3. Attribuer les statuts et niveaux de façon déterministe.

      const newCourseTargets = Object.fromEntries(
        newCourseDefinitions.map(course => [
          course.title,
          {
            status: course.status,
            level: course.level,
          },
        ]),
      )

      const allTargets = {
        ...existingCourseTargets,
        ...newCourseTargets,
      }

      for (const course of courses) {
        const target = allTargets[course.title]

        if (!target) {
          throw new Error(
            `Aucune configuration définie pour le cours "${course.title}".`,
          )
        }

        await queryInterface.bulkUpdate(
          'courses',
          {
            status: target.status,
            level: target.level,
            published_at:
              target.status === 'published' ? now : null,
            updated_at: now,
          },
          { id: course.id },
          { transaction },
        )
      }

      // Vérifier les répartitions.

      const statusCounts = {
        published: 0,
        draft: 0,
        archived: 0,
      }

      const levelCounts = {
        beginner: 0,
        intermediate: 0,
        advanced: 0,
      }

      for (const course of courses) {
        const target = allTargets[course.title]

        statusCounts[target.status]++
        levelCounts[target.level]++
      }

      if (
        statusCounts.published !== 7 ||
        statusCounts.draft !== 3 ||
        statusCounts.archived !== 2
      ) {
        throw new Error('Répartition des statuts incorrecte.')
      }

      if (
        levelCounts.beginner !== 4 ||
        levelCounts.intermediate !== 4 ||
        levelCounts.advanced !== 4
      ) {
        throw new Error('Répartition des niveaux incorrecte.')
      }

      // 4. Compléter chaque cours avec 3 modules et 9 leçons.

      for (const course of courses) {
        const [existingModules] = await sequelize.query(
          `SELECT id, title, position
           FROM course_modules
           WHERE course_id = ?
           ORDER BY position, created_at`,
          {
            replacements: [course.id],
            transaction,
          },
        )

        if (existingModules.length > 3) {
          throw new Error(
            `Le cours "${course.title}" possède déjà plus de 3 modules.`,
          )
        }

        const modulesToCreate = []

        for (
          let index = existingModules.length;
          index < 3;
          index++
        ) {
          modulesToCreate.push({
            id: randomUUID(),
            course_id: course.id,
            title: moduleNames[index],
            position: index + 1,
            created_at: now,
            updated_at: now,
          })
        }

        if (modulesToCreate.length > 0) {
          await queryInterface.bulkInsert(
            'course_modules',
            modulesToCreate,
            { transaction },
          )
        }

        const [modules] = await sequelize.query(
          `SELECT id, title, position
           FROM course_modules
           WHERE course_id = ?
           ORDER BY position, created_at`,
          {
            replacements: [course.id],
            transaction,
          },
        )

        if (modules.length !== 3) {
          throw new Error(
            `Le cours "${course.title}" ne possède pas exactement 3 modules.`,
          )
        }

        for (const module of modules) {
          const [existingLessons] = await sequelize.query(
            `SELECT id, title, position
             FROM lessons
             WHERE module_id = ?
               AND deleted_at IS NULL
             ORDER BY position, created_at`,
            {
              replacements: [module.id],
              transaction,
            },
          )

          if (existingLessons.length > 3) {
            throw new Error(
              `Le module "${module.title}" possède déjà plus de 3 leçons.`,
            )
          }

          const lessonsToCreate = []

          for (
            let index = existingLessons.length;
            index < 3;
            index++
          ) {
            const position = index + 1

            lessonsToCreate.push({
              id: randomUUID(),
              module_id: module.id,
              title: `${module.title} — Leçon ${position}`,
              content: lessonDescriptions[index],
              position,
              created_at: now,
              updated_at: now,
            })
          }

          if (lessonsToCreate.length > 0) {
            await queryInterface.bulkInsert(
              'lessons',
              lessonsToCreate,
              { transaction },
            )
          }
        }
      }

      // 5. Créer exactement 49 inscriptions,
      // réparties équitablement : 7 par cours publié.

      const [publishedCourses] = await sequelize.query(
        `SELECT id, title
         FROM courses
         WHERE status = 'published'
         ORDER BY title`,
        { transaction },
      )

      const [existingEnrollments] = await sequelize.query(
        `SELECT id, course_id, learner_id
         FROM enrollments`,
        { transaction },
      )

      if (publishedCourses.length !== 7) {
        throw new Error('Sept cours publiés sont attendus.')
      }

      if (existingEnrollments.length > 49) {
        throw new Error(
          'Plus de 49 inscriptions existent déjà. Aucune inscription ne sera supprimée.',
        )
      }

      const publishedCourseIds = new Set(
        publishedCourses.map(course => course.id),
      )

      // Conserver les inscriptions existantes.
      // Elles doivent toutes concerner un cours publié.

      for (const enrollment of existingEnrollments) {
        if (!publishedCourseIds.has(enrollment.course_id)) {
          throw new Error(
            'Une inscription existante concerne un cours non publié.',
          )
        }
      }

      const enrollmentPairs = []

      for (
        let courseIndex = 0;
        courseIndex < publishedCourses.length;
        courseIndex++
      ) {
        const course = publishedCourses[courseIndex]

        const existingForCourse = existingEnrollments.filter(
          enrollment => enrollment.course_id === course.id,
        )

        if (existingForCourse.length > 7) {
          throw new Error(
            `Le cours "${course.title}" possède déjà plus de 7 inscriptions.`,
          )
        }

        const selectedLearnerIds = new Set(
          existingForCourse.map(
            enrollment => enrollment.learner_id,
          ),
        )

        // Répartir les apprenants sur les différents cours.
        let offset = 0

        while (selectedLearnerIds.size < 7) {
          const learnerIndex =
            (courseIndex * 3 + offset) % learners.length

          selectedLearnerIds.add(learners[learnerIndex].id)
          offset++
        }

        for (const learnerId of selectedLearnerIds) {
          enrollmentPairs.push({
            course_id: course.id,
            learner_id: learnerId,
          })
        }
      }

      if (enrollmentPairs.length !== 49) {
        throw new Error(
          `49 inscriptions sont attendues, mais ${enrollmentPairs.length} ont été préparées.`,
        )
      }

      const existingEnrollmentKeys = new Set(
        existingEnrollments.map(
          enrollment =>
            `${enrollment.course_id}:${enrollment.learner_id}`,
        ),
      )

      const enrollmentsToInsert = enrollmentPairs
        .filter(
          pair =>
            !existingEnrollmentKeys.has(
              `${pair.course_id}:${pair.learner_id}`,
            ),
        )
        .map(pair => ({
          id: randomUUID(),
          course_id: pair.course_id,
          learner_id: pair.learner_id,
          created_at: now,
          updated_at: now,
        }))

      if (enrollmentsToInsert.length > 0) {
        await queryInterface.bulkInsert(
          'enrollments',
          enrollmentsToInsert,
          { transaction },
        )
      }

      // 6. Créer les progressions des inscriptions publiées.

      const [enrollments] = await sequelize.query(
        `SELECT e.id, e.course_id
         FROM enrollments e
         INNER JOIN courses c ON c.id = e.course_id
         WHERE c.status = 'published'`,
        { transaction },
      )

      const [lessons] = await sequelize.query(
        `SELECT
           l.id,
           cm.course_id,
           cm.position AS module_position,
           l.position AS lesson_position
         FROM lessons l
         INNER JOIN course_modules cm ON cm.id = l.module_id
         WHERE l.deleted_at IS NULL`,
        { transaction },
      )

      const [existingProgress] = await sequelize.query(
        `SELECT enrollment_id, lesson_id
         FROM lesson_progress`,
        { transaction },
      )

      const progressKeys = new Set(
        existingProgress.map(
          progress =>
            `${progress.enrollment_id}:${progress.lesson_id}`,
        ),
      )

      const progressToInsert = []

      for (
        let enrollmentIndex = 0;
        enrollmentIndex < enrollments.length;
        enrollmentIndex++
      ) {
        const enrollment = enrollments[enrollmentIndex]

        const courseLessons = lessons
          .filter(
            lesson =>
              lesson.course_id === enrollment.course_id,
          )
          .sort(
            (a, b) =>
              a.module_position - b.module_position ||
              a.lesson_position - b.lesson_position,
          )

        for (
          let index = 0;
          index < courseLessons.length;
          index++
        ) {
          const lesson = courseLessons[index]

          const key = `${enrollment.id}:${lesson.id}`

          if (progressKeys.has(key)) {
            continue
          }

          const completed =
            index < 3 ||
            (index === 3 && enrollmentIndex % 3 === 0)

          progressToInsert.push({
            id: randomUUID(),
            enrollment_id: enrollment.id,
            lesson_id: lesson.id,
            completed,
            completed_at: completed ? now : null,
            created_at: now,
            updated_at: now,
          })

          progressKeys.add(key)
        }
      }

      if (progressToInsert.length > 0) {
        await queryInterface.bulkInsert(
          'lesson_progress',
          progressToInsert,
          { transaction },
        )
      }

      // 7. Afficher le bilan.

      console.log('Jeu de données de démonstration créé.')
      console.log(`Utilisateurs ajoutés : ${usersToInsert.length}`)
      console.log(`Cours ajoutés : ${coursesToInsert.length}`)
      console.log(`Inscriptions ajoutées : ${enrollmentsToInsert.length}`)
      console.log(`Progressions ajoutées : ${progressToInsert.length}`)
    })
  },

  async down() {
    throw new Error(
      'Suppression automatique désactivée : ce seeder complète des données existantes.',
    )
  },
}
