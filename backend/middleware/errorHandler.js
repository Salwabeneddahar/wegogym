class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;
  error.status = err.status || 'error';

  // Log error for debugging
  if (process.env.NODE_ENV === 'development') {
    console.error('Error Details:', {
      message: error.message,
      statusCode: error.statusCode,
      stack: err.stack,
      error: err
    });
  } else {
    console.error('Error:', error.message);
  }

  // Sequelize Validation Error
  if (err.name === 'SequelizeValidationError') {
    const messages = err.errors.map(e => e.message);
    error.message = `Validation Error: ${messages.join(', ')}`;
    error.statusCode = 400;
  }

  // Sequelize Unique Constraint Error
  if (err.name === 'SequelizeUniqueConstraintError') {
    const field = err.errors[0].path;
    error.message = `Duplicate value for field: ${field}`;
    error.statusCode = 409;
  }

  // Sequelize Database Error
  if (err.name === 'SequelizeDatabaseError') {
    error.message = 'Database operation failed';
    error.statusCode = 500;
  }

  // Sequelize Connection Error
  if (err.name === 'SequelizeConnectionError') {
    error.message = 'Database connection failed';
    error.statusCode = 503;
  }

  // JSON Parse Error
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    error.message = 'Invalid JSON format';
    error.statusCode = 400;
  }

  // Gemini API Errors
  if (error.message.includes('API key')) {
    error.message = 'AI service configuration error';
    error.statusCode = 500;
  }

  if (error.message.includes('quota') || error.message.includes('limit')) {
    error.message = 'AI service temporarily unavailable due to rate limits';
    error.statusCode = 503;
  }

  // Send error response
  res.status(error.statusCode).json({
    success: false,
    status: error.status,
    message: error.message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      error: err
    })
  });
};

const notFound = (req, res, next) => {
  const error = new AppError(`Route not found: ${req.originalUrl}`, 404);
  next(error);
};

module.exports = {
  AppError,
  errorHandler,
  notFound
};