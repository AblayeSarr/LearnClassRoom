'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('exercises', 'language', {
      type: Sequelize.STRING(50),
      allowNull: false,
      defaultValue: 'javascript',
    })
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn('exercises', 'language', {
      type: Sequelize.ENUM('html', 'css', 'javascript', 'typescript', 'python', 'php'),
      allowNull: false,
      defaultValue: 'javascript',
    })
  },
}
