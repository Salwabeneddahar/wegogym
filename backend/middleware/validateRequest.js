const { AppError } = require('./errorHandler');

const validateChatMessage = (req, res, next) => {
  const { content } = req.body;

  if (!content) {
    return next(new AppError('Content is required', 400));
  }

  if (typeof content !== 'string') {
    return next(new AppError('Content must be a string', 400));
  }

  if (content.trim().length === 0) {
    return next(new AppError('Content cannot be empty', 400));
  }

  if (content.length > 5000) {
    return next(new AppError('Content must not exceed 5000 characters', 400));
  }

  req.body.content = content.trim();
  next();
};

const validateQueryParams = (req, res, next) => {
  const { limit, offset, role } = req.query;

  if (limit) {
    const parsedLimit = parseInt(limit);
    if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 1000) {
      return next(new AppError('Limit must be between 1 and 1000', 400));
    }
    req.query.limit = parsedLimit;
  }

  if (offset) {
    const parsedOffset = parseInt(offset);
    if (isNaN(parsedOffset) || parsedOffset < 0) {
      return next(new AppError('Offset must be a non-negative integer', 400));
    }
    req.query.offset = parsedOffset;
  }

  if (role && !['user', 'ai'].includes(role)) {
    return next(new AppError('Role must be either "user" or "ai"', 400));
  }

  next();
};

module.exports = {
  validateChatMessage,
  validateQueryParams
};