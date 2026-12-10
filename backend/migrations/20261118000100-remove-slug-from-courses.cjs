'use strict'

module.exports = {
  async up(queryInterface) {
    await queryInterface.removeIndex(
      'courses',
      'courses_slug_uq',
    )

    await queryInterface.removeColumn('courses', 'slug')
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.addColumn('courses', 'slug', {
      type: Sequelize.STRING(200),
      allowNull: true,
    })

    await queryInterface.addIndex('courses', ['slug'], {
      unique: true,
      name: 'courses_slug_uq',
    })
  },
}
