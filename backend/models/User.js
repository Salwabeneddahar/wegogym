const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.STRING(36),
    primaryKey: true
  },
  username: {
    type: DataTypes.STRING(64),
    allowNull: false,
    unique: true
  },
  email: {
    type: DataTypes.STRING(128),
    allowNull: false,
    unique: true,
    validate: { isEmail: true }
  },
  password_hash: {
    type: DataTypes.STRING(256),
    allowNull: false
  },
  role: {
    type: DataTypes.STRING(24),
    defaultValue: 'user'
  },
  status: {
    type: DataTypes.STRING(24),
    defaultValue: 'Active'
  },
  profile_picture_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  theme: {
    type: DataTypes.STRING(16),
    defaultValue: 'light'
  },
  language: {
    type: DataTypes.STRING(8),
    defaultValue: 'en'
  },
  points: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  streak_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  }
}, {
  tableName: 'users'
});

module.exports = User;
