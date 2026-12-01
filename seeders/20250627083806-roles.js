'use strict';

const { v4: UUIDV4 } = require('uuid');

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

    await queryInterface.bulkInsert('roles', [
      {
        id: UUIDV4(),
        role_name: 'Admin',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: UUIDV4(),
        role_name: 'Hubin',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: UUIDV4(),
        role_name: 'Company',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: UUIDV4(),
        role_name: 'Alumni',
        createdAt: new Date(),
        updatedAt: new Date()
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

    await queryInterface.bulkDelete('roles', null, {});
  }
};
