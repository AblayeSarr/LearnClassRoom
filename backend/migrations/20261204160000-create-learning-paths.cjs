'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('learning_paths', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      slug: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      title: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      prerequisites: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      skills: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      objectives: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      technologies: {
        type: Sequelize.JSON,
        allowNull: true,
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

    await queryInterface.addIndex('learning_paths', ['slug'], {
      unique: true,
      name: 'learning_paths_slug_uq',
    })

    await queryInterface.createTable('learning_path_courses', {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
      },
      learning_path_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'learning_paths',
          key: 'id',
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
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
      position: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      is_required: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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
      'learning_path_courses',
      ['learning_path_id', 'course_id'],
      {
        unique: true,
        name: 'learning_path_courses_unique',
      },
    )
  },

  async down(queryInterface) {
    await queryInterface.dropTable('learning_path_courses')
    await queryInterface.dropTable('learning_paths')
  },
}
