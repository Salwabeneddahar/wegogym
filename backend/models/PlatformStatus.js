const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PlatformStatus = sequelize.define('PlatformStatus', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  is_online: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  maintenance_title: {
    type: DataTypes.STRING(256),
    allowNull: true
  },
  maintenance_message: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'platform_status'
});

module.exports = PlatformStatus;
