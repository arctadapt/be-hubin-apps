'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class EventParticipant extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  EventParticipant.init({
    event_id: DataTypes.UUID,
    user_id: DataTypes.UUID,
    unique_code: DataTypes.STRING,
    presence: DataTypes.BOOLEAN,
    deletedAt: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'EventParticipant',
    tableName: 'event_participants'
  });
  return EventParticipant;
};