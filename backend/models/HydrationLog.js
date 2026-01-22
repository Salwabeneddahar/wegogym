const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const HydrationLog = sequelize.define('HydrationLog', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  amount_ml: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  logged_at: {
    type: DataTypes.DATE,
    allowNull: false
  }
}, {
  tableName: 'hydration_logs'
});

module.exports = HydrationLog;
