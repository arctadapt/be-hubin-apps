'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      User.belongsToMany(models.Role, {
        through: 'user_roles',
        as: 'roles',
        foreignKey: 'user_id',
        otherKey: 'role_id',
      });
      User.hasOne(models.Alumni, {
        foreignKey: 'user_id',
        as: 'alumni',
      });
      User.hasOne(models.Company, {
        foreignKey: 'user_id',
        as: 'company',
      });
      User.hasMany(models.UserActivity, {
        foreignKey: 'user_id',
        as: 'activities'
      })
      // Relasi Alumni
      User.hasMany(models.Expertise, {
        foreignKey: 'user_id',
        as: 'expertises'
      })
      User.hasMany(models.Education, {
        foreignKey: 'user_id',
        as: 'educations'
      })
      User.hasMany(models.Certification, {
        foreignKey: 'user_id',
        as: 'certifications'
      })
      User.hasMany(models.WorkExperience, {
        foreignKey: 'user_id',
        as: 'work_experiences'
      })
      User.hasMany(models.OrganizationExperience, {
        foreignKey: 'user_id',
        as: 'organization_experiences'
      })
      User.hasMany(models.Document, {
        foreignKey: 'user_id',
        as: 'documents'
      })
      // Wishlist
      User.belongsToMany(models.Job, {
        through: 'job_wishlists',
        as: 'wishlists',
        foreignKey: 'user_id',
        otherKey: 'job_id',
      })
    }
  }
  User.init({
    id: {
      allowNull: false,
      primaryKey: true,
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4
    },
    username: DataTypes.STRING,
    first_name: DataTypes.STRING,
    last_name: DataTypes.STRING,
    phone: DataTypes.STRING,
    email: DataTypes.STRING,
    password: DataTypes.STRING,
    deletedAt: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    defaultScope: {
      attributes: { exclude: ['password'] },
    },
    scopes: {
      withPassword: {
        attributes: { include: ['password'] },
      },
    },
  });
  return User;
};