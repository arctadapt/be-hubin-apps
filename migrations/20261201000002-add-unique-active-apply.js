'use strict';

const INDEX_NAME = 'applies_job_user_active_unique';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Data lama bisa sudah terlanjur ganda: pertahankan lamaran paling awal, soft delete sisanya
    await queryInterface.sequelize.query(`
      UPDATE applies SET "deletedAt" = NOW()
      WHERE id IN (
        SELECT id FROM (
          SELECT id, ROW_NUMBER() OVER (
            PARTITION BY job_id, user_id ORDER BY "createdAt" ASC, id ASC
          ) AS row_number
          FROM applies
          WHERE "deletedAt" IS NULL
        ) ranked
        WHERE ranked.row_number > 1
      )
    `);

    // Hanya lamaran aktif yang unik, sehingga alumni tetap bisa melamar ulang setelah membatalkan
    await queryInterface.addIndex('applies', ['job_id', 'user_id'], {
      name: INDEX_NAME,
      unique: true,
      where: { deletedAt: null },
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('applies', INDEX_NAME);
  },
};
