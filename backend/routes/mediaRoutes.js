// Media routes: handles ringtone uploads (public) and vault media uploads (admin-protected) plus health check.
const express = require('express');
const router = express.Router();
const media = require('../controllers/mediaController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.post('/media/ringtones', media.uploadRingtone); // accepts base64 JSON, writes to /uploads/ringtones
router.post('/media/vault', requireAuth, requireAdmin, media.uploadVaultMedia); // admin vault assets -> /uploads/vault
router.get('/media/health', media.mediaHealth);

module.exports = router;
