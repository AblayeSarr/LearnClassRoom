
'use strict'

const { randomUUID } = require('node:crypto')
const { Op } = require('sequelize')

const courseTitle = 'Bases de données SQL et MySQL'
const teacherEmail = 'teacher@cours-alygne.test'
const learnerEmail = 'learner@cours-alygne.test'

const moduleDefinitions = [
  {
    title: 'Fondamentaux SQL',
    position: 1,
    lessons: [
      {
        title: 'Introduction à SQL',
        content: 'Découverte du langage SQL et de son utilisation.',
        position: 1,
      },
      {
        title: 'Les requêtes SELECT',
        content: 'Apprendre à consulter les données avec SELECT.',
        position: 2,
      },
    ],
  },
  {
    title: 'Bases de MySQL',
    position: 2,
    lessons: [
      {
        title: 'Création des tables',
        content: 'Découverte de la création des tables avec CREATE TABLE.',
        position: 1,
      },
      {
        title: 'Relations entre les tables',
        content: 'Comprendre les relations entre les tables.',
        position: 2,
      },
    ],
  },
]

module.exports = {
  async up(queryInterface) {
    const now = new Date()

    const [teachers] = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE email = ? AND role = ? LIMIT 1',
      {
        replacements: [teacherEmail, 'teacher'],
      },
    )

    const [learners] = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE email = ? AND role = ? LIMIT 1',
      {
        replacements: [learnerEmail, 'learner'],
      },
    )

    if (teachers.length === 0 || learners.length === 0) {
      throw new Error(
        'Les utilisateurs de démonstration doivent être créés avant ce seeder.',
      )
    }

    const teacher = teachers[0]
    const learner = learners[0]

    const [courses] = await queryInterface.sequelize.query(
      'SELECT id FROM courses WHERE title = ? AND creator_id = ? LIMIT 1',
      {
        replacements: [courseTitle, teacher.id],
      },
    )

    if (courses.length === 0) {
      throw new Error(
        'Le cours de démonstration du professeur est introuvable.',
      )
    }

    const course = courses[0]

    // Création des modules manquants.
    const moduleTitles = moduleDefinitions.map((module) => module.title)

    const [existingModules] = await queryInterface.sequelize.query(
      'SELECT id, title FROM course_modules WHERE course_id = ? AND title IN (?, ?)',
      {
        replacements: [course.id, ...moduleTitles],
      },
    )

    const existingModuleTitles = existingModules.map(
      (module) => module.title,
    )

    const modulesToInsert = moduleDefinitions
      .filter((module) => !existingModuleTitles.includes(module.title))
      .map((module) => ({
        id: randomUUID(),
        course_id: course.id,
        title: module.title,
        position: module.position,
        created_at: now,
        updated_at: now,
      }))

    if (modulesToInsert.length > 0) {
      await queryInterface.bulkInsert('course_modules', modulesToInsert)
    }

    // Récupération des modules pour créer leurs leçons.
    const [modules] = await queryInterface.sequelize.query(
      'SELECT id, title FROM course_modules WHERE course_id = ? AND title IN (?, ?)',
      {
        replacements: [course.id, ...moduleTitles],
      },
    )

    for (const moduleDefinition of moduleDefinitions) {
      const module = modules.find(
        (item) => item.title === moduleDefinition.title,
      )

      if (!module) {
        throw new Error(
          `Le module "${moduleDefinition.title}" est introuvable.`,
        )
      }

      const lessonTitles = moduleDefinition.lessons.map(
        (lesson) => lesson.title,
      )

      const [existingLessons] = await queryInterface.sequelize.query(
        'SELECT title FROM lessons WHERE module_id = ? AND title IN (?, ?)',
        {
          replacements: [module.id, ...lessonTitles],
        },
      )

      const existingLessonTitles = existingLessons.map(
        (lesson) => lesson.title,
      )

      const lessonsToInsert = moduleDefinition.lessons
        .filter(
          (lesson) => !existingLessonTitles.includes(lesson.title),
        )
        .map((lesson) => ({
          id: randomUUID(),
          module_id: module.id,
          title: lesson.title,
          content: lesson.content,
          position: lesson.position,
          created_at: now,
          updated_at: now,
        }))

      if (lessonsToInsert.length > 0) {
        await queryInterface.bulkInsert('lessons', lessonsToInsert)
      }
    }

    // Inscription de l'apprenant si elle n'existe pas.
    const [existingEnrollments] =
      await queryInterface.sequelize.query(
        'SELECT id FROM enrollments WHERE course_id = ? AND learner_id = ? LIMIT 1',
        {
          replacements: [course.id, learner.id],
        },
      )

    if (existingEnrollments.length === 0) {
      await queryInterface.bulkInsert('enrollments', [
        {
          id: randomUUID(),
          course_id: course.id,
          learner_id: learner.id,
          created_at: now,
          updated_at: now,
        },
      ])
    }

    console.log('Données pédagogiques de démonstration créées.')
  },

  async down(queryInterface) {
    const [teachers] = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE email = ? AND role = ? LIMIT 1',
      {
        replacements: [teacherEmail, 'teacher'],
      },
    )

    const [learners] = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE email = ? AND role = ? LIMIT 1',
      {
        replacements: [learnerEmail, 'learner'],
      },
    )

    if (teachers.length === 0 || learners.length === 0) {
      return
    }

    const [courses] = await queryInterface.sequelize.query(
      'SELECT id FROM courses WHERE title = ? AND creator_id = ? LIMIT 1',
      {
        replacements: [courseTitle, teachers[0].id],
      },
    )

    if (courses.length === 0) {
      return
    }

    const courseId = courses[0].id
    const learnerId = learners[0].id

    await queryInterface.bulkDelete('enrollments', {
      course_id: courseId,
      learner_id: learnerId,
    })

    const [modules] = await queryInterface.sequelize.query(
      'SELECT id FROM course_modules WHERE course_id = ? AND title IN (?, ?)',
      {
        replacements: [
          courseId,
          ...moduleDefinitions.map((module) => module.title),
        ],
      },
    )

    const moduleIds = modules.map((module) => module.id)

    if (moduleIds.length === 0) {
      return
    }

    const lessonTitles = moduleDefinitions.flatMap(
      (module) => module.lessons.map((lesson) => lesson.title),
    )

    await queryInterface.bulkDelete('lessons', {
      module_id: { [Op.in]: moduleIds },
      title: { [Op.in]: lessonTitles },
    })

    await queryInterface.bulkDelete('course_modules', {
      id: { [Op.in]: moduleIds },
    })
  },
}
