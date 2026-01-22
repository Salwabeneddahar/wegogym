const User = require('../models/User');

exports.getProfile = async (req, res, next) => {
  try {
    const id = req.userId;
    const user = await User.findByPk(id, { attributes: { exclude: ['password_hash'] } });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const id = req.userId;
    const allowed = ['username', 'profile_picture_url', 'theme', 'language', 'points', 'streak_count'];
    const updates = {};
    for (const k of allowed) if (k in req.body) updates[k] = req.body[k];

    const [rows] = await User.update(updates, { where: { id } });
    const user = await User.findByPk(id, { attributes: { exclude: ['password_hash'] } });
    res.json({ user });
  } catch (err) {
    next(err);
  }
};
