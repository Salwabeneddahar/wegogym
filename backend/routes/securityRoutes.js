const express = require('express');
const router = express.Router();
const security = require('../controllers/securityController');
const { requireAuth } = require('../middleware/authMiddleware');

router.post('/security/token/verify', security.verifyToken);
router.post('/security/password/change', requireAuth, security.changePassword);
router.post('/security/email/change', requireAuth, security.changeEmail);

module.exports = router;
