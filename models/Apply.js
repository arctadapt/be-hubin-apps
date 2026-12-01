'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Apply extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Apply.belongsTo(models.Job, {
        foreignKey: 'job_id',
        as: 'job'
      })
      Apply.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
      })
      Apply.belongsToMany(models.Document, {
        through: 'apply_documents',
        as: 'documents',
        foreignKey: 'apply_id',
        otherKey: 'document_id',
      })  
      Apply.belongsToMany(models.JobQuestion, {
        through: 'user_answers',
        as: 'answers',
        foreignKey: 'apply_id',
        otherKey: 'job_question_id',
      })
    }
  }
  Apply.init({
    id: {
      allowNull: false,
      primaryKey: true,
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4
    },
    job_id: DataTypes.UUID,
    user_id: DataTypes.UUID,
    status: DataTypes.STRING,
    deletedAt: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'Apply',
    tableName: 'applies'
  });
  return Apply;
};