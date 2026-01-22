const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const NutritionTarget = sequelize.define('NutritionTarget', {
  user_id: {
    type: DataTypes.STRING(36),
    primaryKey: true
  },
  calories_goal: {
    type: DataTypes.INTEGER,
    defaultValue: 2000
  },
  protein_g: {
    type: DataTypes.INTEGER,
    defaultValue: 100
  },
  carbs_g: {
    type: DataTypes.INTEGER,
    defaultValue: 250
  },
  fats_g: {
    type: DataTypes.INTEGER,
    defaultValue: 70
  }
}, {
  tableName: 'nutrition_targets'
});

module.exports = NutritionTarget;
