
'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn(
      'live_participants',
      'ticket_hash',
      {
        type: Sequelize.STRING(64),
        allowNull: true,
      },
    )

    await queryInterface.addColumn(
      'live_participants',
      'ticket_expires_at',
      {
        type: Sequelize.DATE,
        allowNull: true,
      },
    )

    await queryInterface.addColumn(
      'live_participants',
      'ticket_used_at',
      {
        type: Sequelize.DATE,
        allowNull: true,
      },
    )

    await queryInterface.addIndex(
      'live_participants',
      ['ticket_hash'],
      {
        unique: true,
        name: 'live_participants_ticket_hash_uq',
      },
    )
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      'live_participants',
      'live_participants_ticket_hash_uq',
    )

    await queryInterface.removeColumn(
      'live_participants',
      'ticket_used_at',
    )

    await queryInterface.removeColumn(
      'live_participants',
      'ticket_expires_at',
    )

    await queryInterface.removeColumn(
      'live_participants',
      'ticket_hash',
    )
  },
}

