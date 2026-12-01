'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  // Kolom ini sebelumnya tidak ada sehingga soft delete sertifikasi tidak pernah tersimpan
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('certifications', 'deletedAt', {
      allowNull: true,
      type: Sequelize.DATE,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('certifications', 'deletedAt');
  },
};
