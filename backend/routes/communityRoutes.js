const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const community = require('../controllers/communityController');
const reports = require('../controllers/reportsController');

// Posts
router.get('/community/posts', requireAuth, community.listPosts);
router.post('/community/posts', requireAuth, community.createPost);
router.get('/community/posts/:id', requireAuth, community.getPost);
router.patch('/community/posts/:id', requireAuth, community.updatePost);
router.delete('/community/posts/:id', requireAuth, community.deletePost);

// Reactions
router.get('/community/posts/:id/reactions', requireAuth, community.getReactions);
router.post('/community/posts/:id/reactions', requireAuth, community.toggleReaction);

// Reports
router.post('/community/reports', requireAuth, reports.reportPost);
router.get('/community/reports', requireAuth, reports.listReports);

module.exports = router;
