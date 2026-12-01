'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class OrganizationExperience extends Model {
    static associate(models) {
      OrganizationExperience.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
      });
    }
  }

  OrganizationExperience.init({
    user_id: DataTypes.UUID,
    organization_name: DataTypes.STRING,
    position: DataTypes.STRING,
    start_date: DataTypes.DATEONLY,
    end_date: DataTypes.DATEONLY,
    is_active: DataTypes.BOOLEAN,
    description: DataTypes.TEXT,
    deletedAt: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'OrganizationExperience',
    tableName: 'organization_experiences',
  });

  return OrganizationExperience;
};
