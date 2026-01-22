const { User, UserMetric } = require('../models');

async function getSummary(req, res) {
  try {
    const userId = req.userId;

    const user = await User.findByPk(userId, {
      attributes: ['id', 'username', 'email', 'profile_picture_url']
    });

    const metrics = await UserMetric.findByPk(userId);

    const summary = {
      user: user || null,
      metrics: metrics || {
        user_id: userId,
        points: 0,
        streak_count: 0,
        water_intake_ml: 0,
        workouts_completed_today: 0,
        last_active_at: null
      }
    };

    res.json(summary);
  } catch (err) {
    console.error('getSummary error', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { getSummary };
