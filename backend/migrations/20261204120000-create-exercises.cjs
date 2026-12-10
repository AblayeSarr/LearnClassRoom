'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('exercises', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      lesson_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'lessons',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false,
      },
      instructions: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      language: {
        type: Sequelize.ENUM(
          'html',
          'css',
          'javascript',
          'typescript',
          'python',
          'php',
        ),
        allowNull: false,
        defaultValue: 'javascript',
      },
      starter_code: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      tests: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: [],
      },
      position: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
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

    await queryInterface.addIndex('exercises', ['lesson_id'], {
      name: 'exercises_lesson_id_idx',
    })

    await queryInterface.createTable('exercise_submissions', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      exercise_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'exercises',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      code: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      passed: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      results: {
        type: Sequelize.JSON,
        allowNull: true,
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

    await queryInterface.addIndex('exercise_submissions', ['exercise_id'], {
      name: 'exercise_submissions_exercise_id_idx',
    })

    await queryInterface.addIndex(
      'exercise_submissions',
      ['exercise_id', 'user_id'],
      {
        name: 'exercise_submissions_exercise_user_idx',
      },
    )
  },

  async down(queryInterface) {
    await queryInterface.dropTable('exercise_submissions')
    await queryInterface.dropTable('exercises')
  },
}
