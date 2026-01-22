const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Session = sequelize.define('Session', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  refresh_token: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  expires_at: {
    type: DataTypes.DATE,
    allowNull: false
  }
}, {
  tableName: 'sessions'
});

module.exports = Session;
