
'use strict'

const bcrypt = require('bcryptjs')
const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface) {
    const now = new Date()

    const demoUsers = [
      {
        id: randomUUID(),
        name: 'Administrateur Démo',
        email: 'admin@cours-alygne.test',
        role: 'admin',
      },
      {
        id: randomUUID(),
        name: 'Professeur Démo',
        email: 'teacher@cours-alygne.test',
        role: 'teacher',
      },
      {
        id: randomUUID(),
        name: 'Apprenant Démo',
        email: 'learner@cours-alygne.test',
        role: 'learner',
      },
    ]

    const [existingUsers] = await queryInterface.sequelize.query(
      'SELECT email FROM users',
    )

    const existingEmails = existingUsers.map(user => user.email)

    const usersToInsert = demoUsers.filter(
      user => !existingEmails.includes(user.email),
    )

    if (usersToInsert.length === 0) {
      console.log('Les utilisateurs de démonstration existent déjà.')
      return
    }

    const passwordHash = await bcrypt.hash('Password123!', 12)

    const newUsers = usersToInsert.map(user => ({
      ...user,
      password_hash: passwordHash,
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

    await queryInterface.bulkInsert('users', newUsers)

    console.log(`${newUsers.length} utilisateur(s) ajouté(s).`)
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', {
      email: [
        'admin@cours-alygne.test',
        'teacher@cours-alygne.test',
        'learner@cours-alygne.test',
      ],
    })
  },
}
