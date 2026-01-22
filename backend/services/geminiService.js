const config = require('../config/config');
const { AppError } = require('../middleware/errorHandler');

// Provide a safe stub when no external AI key is configured so the backend
// can run locally without external secrets. If a key is present and the
// @google/generative-ai package is available, use it; otherwise return
// a minimal implementation that returns canned responses.
let GeminiImpl = null;

if (config.geminiApiKey) {
  try {
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    class RealGemini {
      constructor() {
        this.genAI = new GoogleGenerativeAI(config.geminiApiKey);
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
        this.systemPrompt = `You are WegoGym AI, a professional fitness and workout assistant.`;
      }

      async generateResponse(userMessage, conversationHistory = []) {
        try {
          let prompt = this.systemPrompt + '\n\n';
          if (conversationHistory.length > 0) {
            prompt += 'Previous conversation:\n';
            conversationHistory.forEach(msg => {
              prompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n`;
            });
            prompt += '\n';
          }
          prompt += `User: ${userMessage}\nAssistant:`;
          const result = await this.model.generateContent(prompt);
          const response = await result.response;
          const text = response.text();
          if (!text || text.trim().length === 0) throw new AppError('Empty response from AI service', 500);
          return text.trim();
        } catch (err) {
          console.error('Gemini real error', err);
          throw err;
        }
      }
    }
    GeminiImpl = new RealGemini();
  } catch (err) {
    console.warn('Could not load real Gemini client, falling back to stub:', err.message);
  }
}

if (!GeminiImpl) {
  // Local stub implementation
  class StubGemini {
    async generateResponse(userMessage, conversationHistory = []) {
      // Return a helpful-but-static response suitable for local demos
      const reply = `AI disabled in local demo mode. Received: "${String(userMessage).slice(0,200)}"`;
      return reply;
    }
  }
  GeminiImpl = new StubGemini();
}

module.exports = GeminiImpl;