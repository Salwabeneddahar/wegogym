const subscriptionService = require('../services/subscriptionService');

exports.getStatus = (req, res) => {
  try {
    const userId = req.params.userId || req.query.userId || req.user?.id;
    if (!userId) return res.status(400).json({ error: 'User ID required' });
    const status = subscriptionService.getStatus(userId);
    return res.json({ userId, status });
  } catch (err) {
    return res.status(500).json({ error: 'Unable to read subscription status' });
  }
};

exports.setStatus = (req, res) => {
  try {
    const body = req.body || {};
    const userId = req.params.userId || body.userId || req.user?.id;
    if (!userId) return res.status(400).json({ error: 'User ID required' });
    const status = (body.status || 'free').toString().toLowerCase();
    if (!['free', 'premium'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const newStatus = subscriptionService.setStatus(userId, status);
    return res.json({ userId, status: newStatus });
  } catch (err) {
    return res.status(500).json({ error: 'Unable to set subscription status' });
  }
};

exports.listAll = (req, res) => {
  try {
    const all = subscriptionService.listAll();
    return res.json({ subscriptions: all });
  } catch (err) {
    return res.status(500).json({ error: 'Unable to list subscriptions' });
  }
};
