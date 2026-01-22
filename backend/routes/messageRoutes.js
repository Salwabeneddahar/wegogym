const express = require('express');
const router = express.Router();
const { sendMessage, getMessages } = require('../controllers/messageController');
const { validateChatMessage, validateQueryParams } = require('../middleware/validateRequest');

router.post('/chat', validateChatMessage, sendMessage);
router.get('/messages', validateQueryParams, getMessages);

module.exports = router;