'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Event extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Event.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'created_by',
      });
      Event.belongsToMany(models.User, {
        through: 'event_participants',
        as: 'participants',
        foreignKey: 'event_id',
        otherKey: 'user_id',
      });
    }
  }
  Event.init({
    id: {
      allowNull: false,
      primaryKey: true,
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4
    },
    title: DataTypes.STRING,
    description: DataTypes.TEXT,
    event_poster: DataTypes.STRING,
    location: DataTypes.TEXT,
    user_id: DataTypes.UUID,
    deletedAt: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'Event',
    tableName: 'events'
  });
  return Event;
};