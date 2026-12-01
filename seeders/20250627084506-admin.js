'use strict';

const bcryptjs = require('bcryptjs');
const { v4: UUIDV4 } = require('uuid');
const { Role } = require('../models');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add seed commands here.
     *
     * Example:
     * await queryInterface.bulkInsert('People', [{
     *   name: 'John Doe',
     *   isBetaMember: false
     * }], {});
    */

   // Di production kredensial admin wajib diberikan lewat environment, bukan default publik
   const email = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
   const password = process.env.SEED_ADMIN_PASSWORD || 'qwertyuiop';
   if (process.env.NODE_ENV === 'production' && !process.env.SEED_ADMIN_PASSWORD) {
     throw new Error('SEED_ADMIN_PASSWORD is required when seeding in production');
   }

   const adminRole = await Role.findOne({ where: { role_name: 'Admin' } });
   if (!adminRole) throw new Error('Admin role not found');

    const userId = UUIDV4()

    const dateNow = new Date();

    await queryInterface.bulkInsert('users', [
      {
        id: userId,
        username: 'Admin1',
        first_name: 'admin',
        last_name: 'user',
        phone: '1234567890',
        email,
        password: bcryptjs.hashSync(password, 10),
        createdAt: dateNow,
        updatedAt: dateNow,
      }
    ], {});
    
    await queryInterface.bulkInsert('user_roles', [
      {
        id: UUIDV4(),
        user_id: userId,
        role_id: adminRole.id,
        createdAt: dateNow,
        updatedAt: dateNow,
      }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */

    await queryInterface.bulkDelete('user_roles', null, {});
    await queryInterface.bulkDelete('users', null, {});
  }
};
