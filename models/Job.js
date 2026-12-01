'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Job extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      Job.belongsTo(models.Company, {
        foreignKey: 'company_id',
        as: 'company'
      })
      Job.belongsTo(models.Category, {
        foreignKey: 'category_id',
        as: 'category'
      });
      Job.hasMany(models.JobQuestion, {
        foreignKey: 'job_id',
        as: 'jobQuestions'
      });
    }
  }
  Job.init({
    id: {
      allowNull: false,
      primaryKey: true,
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
    },
    company_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    category_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    salary: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    position: {
      type: DataTypes.STRING,
      allowNull: false
    },
    placement: {
      type: DataTypes.ENUM('on_site', 'remote'),
      allowNull: false
    },
    requirement:{ 
      type:DataTypes.TEXT,
      allowNull: false 
    },
    description: { 
      type: DataTypes.TEXT,
      allowNull: false
    },
    start_date: {
      type: DataTypes.DATE,
      allowNull: false
    },
    end_date: {
      type: DataTypes.DATE,
      allowNull: false
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    deletedAt: {
    type: DataTypes.DATE,
    allowNull: true
    }
  }, {
    sequelize,
    modelName: 'Job',
  });
  return Job;
};