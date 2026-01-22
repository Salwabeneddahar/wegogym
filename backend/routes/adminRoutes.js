const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Admin auth (local demo)
router.post('/admin/login', adminController.login);
router.get('/admin/users', adminController.listAdmins);

// Audit log endpoints (in-memory)
router.get('/admin/audit', adminController.getAudit);
router.post('/admin/audit', adminController.appendAudit);

// Admin comments fetch (for moderation panel)
router.get('/admin/comments', adminController.getAllComments);

module.exports = router;
