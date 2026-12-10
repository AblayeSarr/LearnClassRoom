'use strict'

const courseLevels = {
  'Introduction à TypeScript': 'beginner',
  'Introduction à Vue JS': 'beginner',
  'JavaScript moderne et ES2026': 'beginner',
  'Développement Web avec Node.js et Express': 'intermediate',
  'API REST avec Express et TypeScript': 'intermediate',
  'Bases de données SQL et MySQL': 'intermediate',
  'React et développement frontend': 'intermediate',
  'Programmation orientée objet': 'intermediate',
  'Tests automatisés avec Vitest': 'intermediate',
  'Architecture logicielle et Design Patterns': 'advanced',
  'Déploiement et DevOps': 'advanced',
}

module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize

    await sequelize.transaction(async (transaction) => {
      const now = new Date()

      for (const [title, level] of Object.entries(courseLevels)) {
        await sequelize.query(
          'UPDATE courses SET level = ?, updated_at = ? WHERE title = ?',
          {
            replacements: [level, now, title],
            transaction,
          },
        )

        console.log(`Niveau « ${level} » attribué au cours « ${title} ».`)
      }
    })
  },

  async down(queryInterface) {
    const sequelize = queryInterface.sequelize

    await sequelize.query(
      "UPDATE courses SET level = 'beginner' WHERE level IN ('beginner', 'intermediate', 'advanced')",
    )
  },
}
