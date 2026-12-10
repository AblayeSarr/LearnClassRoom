
'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('lives', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      course_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'courses',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      teacher_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      access_mode: {
        type: Sequelize.ENUM(
          'enrolled_only',
          'public',
          'public_waiting_room',
        ),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('scheduled', 'live', 'ended'),
        allowNull: false,
        defaultValue: 'scheduled',
      },
      slug: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      started_at: {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: null,
      },
      ended_at: {
        type: Sequelize.DATE,
        allowNull: true,
        defaultValue: null,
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

    await queryInterface.addIndex('lives', ['slug'], {
      unique: true,
      name: 'lives_slug_uq',
    })

    await queryInterface.addIndex('lives', ['course_id'], {
      name: 'lives_course_id_idx',
    })

    await queryInterface.addIndex('lives', ['teacher_id'], {
      name: 'lives_teacher_id_idx',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('lives')
  },
}

