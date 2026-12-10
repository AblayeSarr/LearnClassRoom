'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.removeColumn('lessons', 'video_url')
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn('lessons', 'video_url', {
      type: Sequelize.STRING(500),
      allowNull: true,
    })
  },
}
