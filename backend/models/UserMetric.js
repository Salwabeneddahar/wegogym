const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserMetric = sequelize.define('UserMetric', {
  user_id: {
    type: DataTypes.STRING(36),
    primaryKey: true
  },
  points: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  streak_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  water_intake_ml: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  workouts_completed_today: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  last_active_at: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'user_metrics'
});

module.exports = UserMetric;
