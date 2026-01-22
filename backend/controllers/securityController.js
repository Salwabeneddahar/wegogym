const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../models/User');

exports.verifyToken = async (req, res) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return res.status(401).json({ valid: false });
    const token = auth.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'change_me');
    return res.json({ valid: true, sub: decoded.sub });
  } catch (err) {
    return res.status(401).json({ valid: false });
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { currentPassword, newPassword } = req.body || {};
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Missing fields' });

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const ok = await bcrypt.compare(currentPassword, user.password_hash);
    if (!ok) return res.status(401).json({ message: 'Invalid current password' });

    const hash = await bcrypt.hash(newPassword, 12);
    user.password_hash = hash;
    await user.save();

    res.json({ message: 'Password changed' });
  } catch (err) {
    next(err);
  }
};

exports.changeEmail = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { newEmail, currentPassword } = req.body || {};
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!newEmail || !currentPassword) return res.status(400).json({ message: 'Missing fields' });

    const user = await User.findByPk(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const ok = await bcrypt.compare(currentPassword, user.password_hash);
    if (!ok) return res.status(401).json({ message: 'Invalid current password' });

    user.email = newEmail;
    await user.save();
    res.json({ message: 'Email changed', email: user.email });
  } catch (err) {
    next(err);
  }
};
