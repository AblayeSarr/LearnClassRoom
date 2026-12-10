'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('questions', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      technology: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      skill: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      level: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'beginner',
      },
      type: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'single',
      },
      prompt: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      options: {
        type: Sequelize.JSON,
        allowNull: false,
      },
      correct_options: {
        type: Sequelize.JSON,
        allowNull: false,
      },
      explanation: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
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

    await queryInterface.addIndex('questions', ['technology'], {
      name: 'questions_technology_idx',
    })

    await queryInterface.addIndex('questions', ['skill'], {
      name: 'questions_skill_idx',
    })

    await queryInterface.createTable('quizzes', {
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
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      pass_score: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 60,
      },
      randomize: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      question_count: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      is_published: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      position: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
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

    await queryInterface.addIndex('quizzes', ['lesson_id'], {
      name: 'quizzes_lesson_id_idx',
    })

    await queryInterface.createTable('quiz_questions', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      quiz_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'quizzes',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      question_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'questions',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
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

    await queryInterface.addIndex('quiz_questions', ['quiz_id', 'question_id'], {
      name: 'quiz_questions_unique',
      unique: true,
    })

    await queryInterface.createTable('quiz_attempts', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      quiz_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'quizzes',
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
      question_ids: {
        type: Sequelize.JSON,
        allowNull: false,
      },
      answers: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      correct_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      total: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      score: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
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
      skill_results: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      started_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      completed_at: {
        type: Sequelize.DATE,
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

    await queryInterface.addIndex('quiz_attempts', ['quiz_id', 'user_id'], {
      name: 'quiz_attempts_quiz_user_idx',
    })

    await queryInterface.addIndex('quiz_attempts', ['user_id'], {
      name: 'quiz_attempts_user_id_idx',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('quiz_attempts')
    await queryInterface.dropTable('quiz_questions')
    await queryInterface.dropTable('quizzes')
    await queryInterface.dropTable('questions')
  },
}
