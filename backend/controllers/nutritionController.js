const { NutritionTarget } = require('../models');

async function getTargets(req, res) {
  try {
    const userId = req.userId;
    let t = await NutritionTarget.findByPk(userId);
    if (!t) {
      // return defaults
      return res.json({ user_id: userId, calories_goal: 2000, protein_g: 100, carbs_g: 250, fats_g: 70 });
    }
    res.json(t);
  } catch (err) {
    console.error('getTargets error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function updateTargets(req, res) {
  try {
    const userId = req.userId;
    const payload = req.body || {};
    let t = await NutritionTarget.findByPk(userId);
    if (!t) {
      t = await NutritionTarget.create(Object.assign({ user_id: userId }, payload));
      return res.status(201).json(t);
    }
    await t.update(payload);
    res.json(t);
  } catch (err) {
    console.error('updateTargets error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { getTargets, updateTargets };
