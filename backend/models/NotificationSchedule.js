const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const NotificationSchedule = sequelize.define('NotificationSchedule', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  scheduled_at: {
    type: DataTypes.DATE,
    allowNull: false
  },
  payload: {
    type: DataTypes.JSON,
    allowNull: true
  },
  status: {
    type: DataTypes.STRING(32),
    defaultValue: 'scheduled'
  }
}, {
  tableName: 'notification_schedules'
});

module.exports = NotificationSchedule;
