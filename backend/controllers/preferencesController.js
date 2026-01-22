const { UserPreference, UserMetric, User } = require('../models');

async function getPreferences(req, res) {
  try {
    const userId = req.userId;
    let prefs = await UserPreference.findByPk(userId);
    if (!prefs) {
      // return sensible defaults
      return res.json({
        user_id: userId,
        selected_movement_id: null,
        coaching_level: 'beginner',
        voice_enabled: false,
        alarm_sound_id: null,
        custom_alarm_data: null
      });
    }
    res.json(prefs);
  } catch (err) {
    console.error('getPreferences error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function updatePreferences(req, res) {
  try {
    const userId = req.userId;
    const payload = req.body || {};
    let prefs = await UserPreference.findByPk(userId);
    if (!prefs) {
      prefs = await UserPreference.create(Object.assign({ user_id: userId }, payload));
      return res.status(201).json(prefs);
    }
    await prefs.update(payload);
    res.json(prefs);
  } catch (err) {
    console.error('updatePreferences error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = {
  getPreferences,
  updatePreferences
};
