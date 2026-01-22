const messageService = require('../services/messageService');
const asyncHandler = require('../middleware/asyncHandler');
const { AppError } = require('../middleware/errorHandler');

// @desc    Send a chat message and get AI response
// @route   POST /api/chat
// @access  Public
const sendMessage = asyncHandler(async (req, res, next) => {
  const { content } = req.body;

  // Process message and get AI response
  const result = await messageService.processUserMessage(content);

  res.status(201).json({
    success: true,
    message: 'Message processed successfully',
    data: {
      userMessage: result.userMessage,
      aiResponse: result.aiMessage
    }
  });
});

// @desc    Get all messages
// @route   GET /api/messages
// @access  Public
const getMessages = asyncHandler(async (req, res, next) => {
  const { limit, offset, role } = req.query;

  const options = {};
  if (limit) options.limit = limit;
  if (offset) options.offset = offset;
  if (role) options.role = role;

  const result = await messageService.getAllMessages(options);

  res.status(200).json({
    success: true,
    count: result.messages.length,
    total: result.total,
    data: result.messages
  });
});

module.exports = {
  sendMessage,
  getMessages
};