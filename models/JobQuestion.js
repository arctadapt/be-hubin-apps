'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class JobQuestion extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      JobQuestion.belongsTo(models.Job, {
        foreignKey: 'job_id',
        as: 'job'
      });
    }
  }
  JobQuestion.init({
    id: {
      allowNull: false,
      primaryKey: true,
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
    },
    job_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    deletedAt: {
      type:DataTypes.DATE,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'JobQuestion',
  });
  return JobQuestion;
};