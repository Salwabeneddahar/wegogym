const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MealImage = sequelize.define('MealImage', {
  id: {
    type: DataTypes.STRING(64),
    primaryKey: true
  },
  meal_id: {
    type: DataTypes.STRING(64),
    allowNull: false
  },
  user_id: {
    type: DataTypes.STRING(36),
    allowNull: false
  },
  filename: {
    type: DataTypes.STRING(250),
    allowNull: true
  },
  url: {
    type: DataTypes.STRING(1024),
    allowNull: true
  },
  mime_type: {
    type: DataTypes.STRING(64),
    allowNull: true
  },
  size_bytes: {
    type: DataTypes.INTEGER,
    allowNull: true
  }
}, {
  tableName: 'meal_images'
});

module.exports = MealImage;
