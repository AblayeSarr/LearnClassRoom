
'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('live_participants', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      live_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'lives',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      guest_name: {
        type: Sequelize.STRING(150),
        allowNull: true,
      },
      guest_email: {
        type: Sequelize.STRING(254),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM('waiting', 'admitted', 'rejected'),
        allowNull: false,
        defaultValue: 'waiting',
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    })

    await queryInterface.addIndex(
      'live_participants',
      ['live_id', 'user_id'],
      {
        unique: true,
        name: 'live_participants_live_user_uq',
      },
    )

    await queryInterface.addIndex(
      'live_participants',
      ['live_id', 'guest_email'],
      {
        unique: true,
        name: 'live_participants_live_guest_email_uq',
      },
    )

    await queryInterface.addIndex(
      'live_participants',
      ['live_id', 'status'],
      {
        name: 'live_participants_live_status_idx',
      },
    )
  },

  async down(queryInterface) {
    await queryInterface.dropTable('live_participants')
  },
}

