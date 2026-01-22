const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const LifestyleTask = sequelize.define('LifestyleTask', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  title: {
    type: DataTypes.STRING(250),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  time: {
    type: DataTypes.STRING(32),
    allowNull: true
  },
  category: {
    type: DataTypes.STRING(64),
    allowNull: true
  },
  priority: {
    type: DataTypes.STRING(16),
    allowNull: true
  },
  completed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  points_awarded: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  tableName: 'lifestyle_tasks'
});

module.exports = LifestyleTask;
