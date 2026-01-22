const express = require('express');
const router = express.Router();
const userCtrl = require('../controllers/userController');
const { requireAuth } = require('../middleware/authMiddleware');
const prefsCtrl = require('../controllers/preferencesController');
const summaryCtrl = require('../controllers/summaryController');
const lifestyleCtrl = require('../controllers/lifestyleController');
const notificationCtrl = require('../controllers/notificationController');
const mealsCtrl = require('../controllers/mealsController');
const hydrationCtrl = require('../controllers/hydrationController');
const nutritionCtrl = require('../controllers/nutritionController');

router.get('/users/me', requireAuth, userCtrl.getProfile);
router.patch('/users/me', requireAuth, userCtrl.updateProfile);
router.get('/users/me/preferences', requireAuth, prefsCtrl.getPreferences);
router.patch('/users/me/preferences', requireAuth, prefsCtrl.updatePreferences);
router.get('/users/me/summary', requireAuth, summaryCtrl.getSummary);

// Lifestyle tasks
router.get('/users/me/lifestyle/tasks', requireAuth, lifestyleCtrl.getTasks);
router.post('/users/me/lifestyle/tasks', requireAuth, lifestyleCtrl.saveTask);
router.put('/users/me/lifestyle/tasks', requireAuth, lifestyleCtrl.updateTasks);
router.delete('/users/me/lifestyle/tasks/:id', requireAuth, lifestyleCtrl.deleteTask);

// Notification schedules
router.get('/users/me/notifications/schedules', requireAuth, notificationCtrl.listSchedules);
router.post('/users/me/notifications/schedules', requireAuth, notificationCtrl.createSchedule);
router.delete('/users/me/notifications/schedules/:id', requireAuth, notificationCtrl.cancelSchedule);

// Meals (metadata + images)
router.get('/users/me/meals', requireAuth, mealsCtrl.listMeals);
router.post('/users/me/meals', requireAuth, mealsCtrl.createMeal);
router.get('/users/me/meals/:id', requireAuth, mealsCtrl.getMeal);
router.patch('/users/me/meals/:id', requireAuth, mealsCtrl.updateMeal);
router.delete('/users/me/meals/:id', requireAuth, mealsCtrl.deleteMeal);
router.post('/users/me/meals/:id/images', requireAuth, mealsCtrl.addMealImage);
router.get('/users/me/meals/:id/images', requireAuth, mealsCtrl.listMealImages);

// Hydration
router.get('/users/me/hydration', requireAuth, hydrationCtrl.listHydration);
router.post('/users/me/hydration', requireAuth, hydrationCtrl.addHydration);
router.delete('/users/me/hydration/:id', requireAuth, hydrationCtrl.deleteHydration);

// Nutrition targets
router.get('/users/me/nutrition/targets', requireAuth, nutritionCtrl.getTargets);
router.post('/users/me/nutrition/targets', requireAuth, nutritionCtrl.updateTargets);

module.exports = router;
