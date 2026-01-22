const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');

router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/logout', auth.logout);
router.post('/auth/refresh', auth.refresh);

module.exports = router;
