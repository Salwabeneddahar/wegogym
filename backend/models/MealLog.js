const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MealLog = sequelize.define('MealLog', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  name: {
    type: DataTypes.STRING(250),
    allowNull: true
  },
  calories: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  meal_time: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  tableName: 'meal_logs'
});

module.exports = MealLog;
