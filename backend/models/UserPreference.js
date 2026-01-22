const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserPreference = sequelize.define('UserPreference', {
  user_id: {
    type: DataTypes.STRING(36),
    primaryKey: true
  },
  selected_movement_id: {
    type: DataTypes.STRING(128),
    allowNull: true
  },
  coaching_level: {
    type: DataTypes.STRING(32),
    allowNull: true
  },
  voice_enabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  alarm_sound_id: {
    type: DataTypes.STRING(64),
    allowNull: true
  },
  custom_alarm_data: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'user_preferences'
});

module.exports = UserPreference;
