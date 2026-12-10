'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('lives', 'scheduled_at', {
      type: Sequelize.DATE,
      allowNull: true,
    })

    // Les lives créés avant cette évolution restent exploitables : ils sont
    // considérés comme programmés à leur date de création, pour une heure.
    await queryInterface.sequelize.query(
      'UPDATE lives SET scheduled_at = created_at WHERE scheduled_at IS NULL',
    )
    await queryInterface.sequelize.query(
      'UPDATE lives SET duration = 60 WHERE duration IS NULL',
    )

    await queryInterface.changeColumn('lives', 'scheduled_at', {
      type: Sequelize.DATE,
      allowNull: false,
    })
    await queryInterface.changeColumn('lives', 'duration', {
      type: Sequelize.INTEGER,
      allowNull: false,
    })

    await queryInterface.addIndex('lives', ['scheduled_at'], {
      name: 'lives_scheduled_at_idx',
    })
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeIndex('lives', 'lives_scheduled_at_idx')
    await queryInterface.changeColumn('lives', 'duration', {
      type: Sequelize.INTEGER,
      allowNull: true,
    })
    await queryInterface.removeColumn('lives', 'scheduled_at')
  },
}
