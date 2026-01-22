const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PostReport = sequelize.define('PostReport', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  post_id: {
    type: DataTypes.STRING(64),
    allowNull: false
  },
  reporter_user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  reason_code: {
    type: DataTypes.STRING(64),
    allowNull: false
  },
  details: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  status: {
    type: DataTypes.STRING(32),
    defaultValue: 'open'
  }
}, {
  tableName: 'post_reports'
});

module.exports = PostReport;
