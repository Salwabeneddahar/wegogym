const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');

// GET current subscription status for a user
router.get('/subscription/status', subscriptionController.getStatus); // legacy query-based
router.get('/subscription/:userId', subscriptionController.getStatus);

// POST update subscription status for a user
router.post('/subscription', subscriptionController.setStatus);
router.post('/subscription/:userId', subscriptionController.setStatus);

// Admin: list all subscriptions
router.get('/subscriptions', subscriptionController.listAll);

module.exports = router;
