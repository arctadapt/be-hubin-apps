'use strict';

const INDEX_NAME = 'job_wishlists_user_job_unique';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Hapus duplikat lama (sisakan satu baris per user dan lowongan)
    await queryInterface.sequelize.query(`
      DELETE FROM job_wishlists
      WHERE id IN (
        SELECT id FROM (
          SELECT id, ROW_NUMBER() OVER (
            PARTITION BY user_id, job_id ORDER BY "createdAt" ASC, id ASC
          ) AS row_number
          FROM job_wishlists
        ) ranked
        WHERE ranked.row_number > 1
      )
    `);

    await queryInterface.addIndex('job_wishlists', ['user_id', 'job_id'], {
      name: INDEX_NAME,
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('job_wishlists', INDEX_NAME);
  },
};
