const { Message } = require('../models');
const geminiService = require('./geminiService');
const { AppError } = require('../middleware/errorHandler');

class MessageService {
  async saveMessage(content, role) {
    try {
      const message = await Message.create({
        content: content.trim(),
        role
      });
      return message;
    } catch (error) {
      console.error('Error saving message:', error);
      throw new AppError('Failed to save message to database', 500);
    }
  }

  async getConversationHistory(limit = 10) {
    try {
      const messages = await Message.findAll({
        order: [['created_at', 'DESC']],
        limit,
        attributes: ['id', 'content', 'role', 'created_at']
      });
      
      return messages.reverse();
    } catch (error) {
      console.error('Error fetching conversation history:', error);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response body:', await error.response.text());
      }
      throw new AppError('Failed to fetch conversation history', 500);
    }
  }

  async processUserMessage(userMessage) {
    try {
      // Save user message
      const savedUserMessage = await this.saveMessage(userMessage, 'user');

      // Get conversation history (last 10 messages)
      const history = await this.getConversationHistory(10);

      // Generate AI response
      let aiResponse;
      try {
        aiResponse = await geminiService.generateResponse(
          userMessage,
          history.slice(0, -1)
        );
      } catch (error) {
        if (error.message.includes('AI service')) {
          throw new AppError(error.message, 503);
        }
        throw new AppError('Failed to generate AI response', 500);
      }

      // Save AI response
      const savedAiMessage = await this.saveMessage(aiResponse, 'ai');

      return {
        userMessage: savedUserMessage,
        aiMessage: savedAiMessage
      };

    } catch (error) {
      throw error;
    }
  }

  async getAllMessages(options = {}) {
    try {
      const { limit, offset, role } = options;

      const queryOptions = {
        order: [['created_at', 'ASC']],
        attributes: ['id', 'content', 'role', 'created_at', 'updated_at']
      };

      if (limit) queryOptions.limit = limit;
      if (offset) queryOptions.offset = offset;
      if (role) queryOptions.where = { role };

      const messages = await Message.findAll(queryOptions);
      const totalCount = await Message.count(role ? { where: { role } } : {});

      return {
        messages,
        total: totalCount
      };

    } catch (error) {
      console.error('Error fetching messages:', error);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response body:', await error.response.text());
      }
      throw new AppError('Failed to fetch messages', 500);
    }
  }
}

module.exports = new MessageService();