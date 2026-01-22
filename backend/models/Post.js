const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Post = sequelize.define('Post', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  category: {
    type: DataTypes.STRING(64),
    allowNull: true
  },
  media: {
    type: DataTypes.JSON,
    allowNull: true
  },
  is_hidden: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  tableName: 'posts'
});

module.exports = Post;
