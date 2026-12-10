'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('courses', {
      id: { 
        type: Sequelize.UUID, 
        allowNull: false, 
        primaryKey: true 
      },
      title: { 
        type: Sequelize.STRING(200), 
        allowNull: false 
      },
      slug: { 
        type: Sequelize.STRING(200), 
        allowNull: false 
      },
      description: { 
        type: Sequelize.TEXT, 
        allowNull: true 
      },
      status: {
        type: Sequelize.ENUM('draft', 'published'),
        allowNull: false,
        defaultValue: 'draft',
      },
      published_at: { 
        type: Sequelize.DATE, 
        allowNull: true 
      },
      creator_id: { 
        type: Sequelize.UUID, 
        allowNull: true 
      },
      created_at: { 
        type: Sequelize.DATE, 
        allowNull: false 
      },
      updated_at: { 
        type: Sequelize.DATE, 
        allowNull: false 
      },
    })

    await queryInterface.addIndex('courses', ['slug'], {
      unique: true,
      name: 'courses_slug_uq',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('courses')
  },
}