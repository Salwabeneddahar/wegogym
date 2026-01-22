const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Reaction = sequelize.define('Reaction', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  post_id: {
    type: DataTypes.STRING(64),
    allowNull: false
  },
  user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  type: {
    type: DataTypes.STRING(32),
    allowNull: false,
    defaultValue: 'like'
  }
}, {
  tableName: 'reactions'
});

module.exports = Reaction;
