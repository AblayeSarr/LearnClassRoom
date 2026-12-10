'use strict'

const { randomUUID } = require('node:crypto')
const { Op } = require('sequelize')

const demoCourseTitles = [
  'Introduction à TypeScript',
  'Développement Web avec Node.js et Express',
  'Bases de données SQL et MySQL',
  'Sécurité et authentification JWT',
  'Architecture logicielle et Design Patterns',
]

module.exports = {
  async up(queryInterface) {
    const now = new Date()

    const [users] = await queryInterface.sequelize.query(
      `SELECT id, email, role
       FROM users
       WHERE email IN (?, ?)`,
      {
        replacements: [
          'admin@cours-alygne.test',
          'teacher@cours-alygne.test',
        ],
      },
    )

    const admin = users.find(
      user =>
        user.email === 'admin@cours-alygne.test' &&
        user.role === 'admin',
    )

    const teacher = users.find(
      user =>
        user.email === 'teacher@cours-alygne.test' &&
        user.role === 'teacher',
    )

    if (!admin || !teacher) {
      throw new Error(
        'Les utilisateurs administrateur et professeur doivent exister avant la création des cours.',
      )
    }

    const demoCourses = [
      {
        id: randomUUID(),
        title: 'Introduction à TypeScript',
        description:
          'Apprenez les bases de TypeScript : types, interfaces, génériques et configuration de projet.',
        status: 'published',
        published_at: now,
        creator_id: admin.id,
      },
      {
        id: randomUUID(),
        title: 'Développement Web avec Node.js et Express',
        description:
          'Créez des APIs REST modernes avec Node.js, Express 5 et TypeScript strict.',
        status: 'draft',
        published_at: null,
        creator_id: admin.id,
      },
      {
        id: randomUUID(),
        title: 'Bases de données SQL et MySQL',
        description:
          'Modélisation de données, requêtes SQL, jointures, indexation et optimisation avec MySQL.',
        status: 'published',
        published_at: now,
        creator_id: teacher.id,
      },
      {
        id: randomUUID(),
        title: 'Sécurité et authentification JWT',
        description:
          "Mettez en place l'authentification par jeton JWT, refresh tokens et contrôle d'accès basé sur les rôles.",
        status: 'draft',
        published_at: null,
        creator_id: teacher.id,
      },
      {
        id: randomUUID(),
        title: 'Architecture logicielle et Design Patterns',
        description:
          'Principes SOLID, architecture en couches, repositories, services et patterns de conception appliqués.',
        status: 'published',
        published_at: now,
        creator_id: admin.id,
      },
    ]

    const [existingCourses] = await queryInterface.sequelize.query(
      `SELECT title, creator_id
       FROM courses
       WHERE title IN (?, ?, ?, ?, ?)
       AND creator_id IN (?, ?)`,
      {
        replacements: [
          ...demoCourseTitles,
          admin.id,
          teacher.id,
        ],
      },
    )

    const existingCourseKeys = existingCourses.map(
      course => `${course.creator_id}:${course.title}`,
    )

    const coursesToInsert = demoCourses
      .filter(
        course =>
          !existingCourseKeys.includes(
            `${course.creator_id}:${course.title}`,
          ),
      )
      .map(course => ({
        ...course,
        created_at: now,
        updated_at: now,
      }))

    if (coursesToInsert.length === 0) {
      console.log('Les cours de démonstration existent déjà.')
      return
    }

    await queryInterface.bulkInsert('courses', coursesToInsert)

    console.log(`${coursesToInsert.length} cours ajouté(s).`)
  },

  async down(queryInterface) {
    const [users] = await queryInterface.sequelize.query(
      `SELECT id
       FROM users
       WHERE email IN (?, ?)`,
      {
        replacements: [
          'admin@cours-alygne.test',
          'teacher@cours-alygne.test',
        ],
      },
    )

    const creatorIds = users.map(user => user.id)

    if (creatorIds.length === 0) {
      return
    }

    await queryInterface.bulkDelete('courses', {
      title: {
        [Op.in]: demoCourseTitles,
      },
      creator_id: {
        [Op.in]: creatorIds,
      },
    })
  },
}
