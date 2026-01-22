const { MealLog, MealImage } = require('../models');
const { v4: uuidv4 } = require('uuid');

async function listMeals(req, res) {
  try {
    const userId = req.userId;
    const meals = await MealLog.findAll({ where: { user_id: userId }, order: [['meal_time', 'DESC']] });
    res.json(meals);
  } catch (err) {
    console.error('listMeals error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function createMeal(req, res) {
  try {
    const userId = req.userId;
    const payload = req.body || {};
    const id = payload.id || `meal-${uuidv4()}`;
    const meal = await MealLog.create(Object.assign({ id, user_id: userId }, payload));
    res.status(201).json(meal);
  } catch (err) {
    console.error('createMeal error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function getMeal(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const meal = await MealLog.findOne({ where: { id, user_id: userId } });
    if (!meal) return res.status(404).json({ error: 'Not found' });
    res.json(meal);
  } catch (err) {
    console.error('getMeal error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function updateMeal(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const meal = await MealLog.findOne({ where: { id, user_id: userId } });
    if (!meal) return res.status(404).json({ error: 'Not found' });
    await meal.update(req.body || {});
    res.json(meal);
  } catch (err) {
    console.error('updateMeal error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function deleteMeal(req, res) {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const deleted = await MealLog.destroy({ where: { id, user_id: userId } });
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  } catch (err) {
    console.error('deleteMeal error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function addMealImage(req, res) {
  try {
    const userId = req.userId;
    const { id: mealId } = req.params;
    const payload = req.body || {};
    const imgId = `mi-${uuidv4()}`;
    const record = await MealImage.create(Object.assign({ id: imgId, meal_id: mealId, user_id: userId }, payload));
    res.status(201).json(record);
  } catch (err) {
    console.error('addMealImage error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function listMealImages(req, res) {
  try {
    const userId = req.userId;
    const { id: mealId } = req.params;
    const imgs = await MealImage.findAll({ where: { meal_id: mealId, user_id: userId }, order: [['created_at','ASC']] });
    res.json(imgs);
  } catch (err) {
    console.error('listMealImages error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { listMeals, createMeal, getMeal, updateMeal, deleteMeal, addMealImage, listMealImages };
