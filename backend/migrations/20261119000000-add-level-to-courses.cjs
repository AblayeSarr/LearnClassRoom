'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('courses', 'level', {
      type: Sequelize.ENUM('beginner', 'intermediate', 'advanced'),
      allowNull: false,
      defaultValue: 'beginner',
    })
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('courses', 'level')
  },
}