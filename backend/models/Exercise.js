// Exercise model: canonical movement definition shared by admin vault + client library/workout flows.
// Stored in MySQL via Sequelize; also used by fallback JSON persistence in exerciseController when DB is down.
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Represents a single movement with metadata and media. Field names mirror frontend types (VaultExercise/ExerciseDefinition).
const Exercise = sequelize.define('Exercise', {
  id: {
    type: DataTypes.STRING,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: true
  },
  label_key: {
    type: DataTypes.STRING,
    allowNull: true
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'full_body'
  },
  difficulty: {
    type: DataTypes.ENUM('beginner', 'intermediate', 'advanced'),
    allowNull: false,
    defaultValue: 'beginner'
  },
  equipment_key: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'vault.equipment.bodyweight'
  },
  met_value: {
    type: DataTypes.FLOAT,
    allowNull: false,
    defaultValue: 3.0
  },
  instructions: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  target_muscles: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  common_mistakes: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  },
  image_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  media_type: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'IMAGE'
  },
  primary_media_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  poster_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  like_count: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  is_public: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  media_assets: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: []
  }
}, {
  tableName: 'exercises'
});

module.exports = Exercise;
