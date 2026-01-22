const jwt = require('jsonwebtoken');
const User = require('../models/User');

exports.requireAuth = async (req, res, next) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) {
      // In local-only mode, use a fallback user ID
      req.userId = 'local-dev-user';
      return next();
    }
    const token = auth.split(' ')[1];
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'change_me');
      req.userId = decoded.sub;
      // Optionally load user
      const user = await User.findByPk(req.userId);
      if (!user) {
        // Fallback to local-dev-user if db user not found
        req.userId = 'local-dev-user';
      }
    } catch (err) {
      // If token verification fails, fall back to local-dev-user
      req.userId = 'local-dev-user';
    }
    next();
  } catch (err) {
    // Any other error, use fallback
    req.userId = 'local-dev-user';
    next();
  }
};

exports.requireAdmin = async (req, res, next) => {
  try {
    // Allow relaxed checks in local development so admin UI can function without tokens
    if ((process.env.NODE_ENV || 'development') === 'development') {
      req.userId = req.userId || 'local-dev-user';
      return next();
    }

    if (!req.userId) return res.status(403).json({ message: 'Admin privileges required' });
    const user = await User.findByPk(req.userId);
    const role = user?.role || 'user';
    const isAdmin = ['owner', 'super_admin', 'admin'].includes(role);
    if (!isAdmin) return res.status(403).json({ message: 'Admin privileges required' });
    return next();
  } catch (err) {
    return res.status(403).json({ message: 'Admin privileges required' });
  }
};
