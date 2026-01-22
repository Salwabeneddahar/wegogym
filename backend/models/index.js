const { sequelize } = require('../config/database');
const Message = require('./Message');
const User = require('./User');
const Session = require('./Session');
const PlatformStatus = require('./PlatformStatus');
const UserPreference = require('./UserPreference');
const UserMetric = require('./UserMetric');
const LifestyleTask = require('./LifestyleTask');
const NotificationSchedule = require('./NotificationSchedule');
const MealLog = require('./MealLog');
const MealImage = require('./MealImage');
const HydrationLog = require('./HydrationLog');
const NutritionTarget = require('./NutritionTarget');
const Post = require('./Post');
const Reaction = require('./Reaction');
const PostReport = require('./PostReport');
const Exercise = require('./Exercise');

module.exports = {
  sequelize,
  Message,
  User,
  Session,
  PlatformStatus
  ,UserPreference,
  UserMetric
  ,LifestyleTask,
  NotificationSchedule
  ,MealLog,
  MealImage,
  HydrationLog,
  NutritionTarget
  ,Post,
  Reaction,
  PostReport
  ,Exercise
};