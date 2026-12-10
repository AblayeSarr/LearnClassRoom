'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('courses', 'technologies', {
      type: Sequelize.JSON,
      allowNull: true,
    })

    await queryInterface.addColumn('courses', 'skills', {
      type: Sequelize.JSON,
      allowNull: true,
    })

    await queryInterface.addColumn('courses', 'objectives', {
      type: Sequelize.JSON,
      allowNull: true,
    })

    await queryInterface.addColumn('courses', 'prerequisites', {
      type: Sequelize.JSON,
      allowNull: true,
    })
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('courses', 'prerequisites')
    await queryInterface.removeColumn('courses', 'objectives')
    await queryInterface.removeColumn('courses', 'skills')
    await queryInterface.removeColumn('courses', 'technologies')
  },
}
