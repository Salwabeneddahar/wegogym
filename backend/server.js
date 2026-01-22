const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const config = require('./config/config');
const { connectDB } = require('./config/database');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const models = require('./models');

const app = express();

// Security Middleware
app.use(helmet());

// CORS Configuration
app.use(cors({
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body Parser Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging Middleware
if (config.nodeEnv === 'development') {
  app.use(morgan('dev'));
}

// Health Check Route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'WegoGym API is running',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv
  });
});

// Lightweight ping endpoint used by some clients/tests (accept POST)
app.post('/ping', (req, res) => {
  res.status(200).json({ ok: true, timestamp: new Date().toISOString() });
});

// Routes
// Core Phase 1 routes: messages (existing), auth, users, platform
app.use('/api', require('./routes/messageRoutes'));
app.use('/api', require('./routes/authRoutes'));
app.use('/api', require('./routes/userRoutes'));
// Community routes (posts, reactions, reports)
app.use('/api', require('./routes/communityRoutes'));
// Exercise Library route (local-only demo)
app.use('/api', require('./routes/exerciseRoutes'));

// Media and Security Phase-8 routes
app.use('/api', require('./routes/mediaRoutes'));
app.use('/api', require('./routes/securityRoutes'));
// Subscription (Phase-9 local demo)
app.use('/api', require('./routes/subscriptionRoutes'));
// Admin + audit (Phase-10 local demo)
app.use('/api', require('./routes/adminRoutes'));

// Serve uploads directory (created on demand by media controller)
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  try { fs.mkdirSync(uploadsDir, { recursive: true }); } catch (e) {}
}
app.use('/uploads', express.static(uploadsDir));

// Platform status endpoint
app.get('/api/platform/status', async (req, res) => {
  try {
    const { PlatformStatus } = require('./models');
    const status = await PlatformStatus.findOne();
    if (!status) return res.json({ isOnline: true, maintenanceTitle: null, maintenanceMessage: null });
    return res.json({ isOnline: status.is_online, maintenanceTitle: status.maintenance_title, maintenanceMessage: status.maintenance_message });
  } catch (err) {
    return res.json({ isOnline: true, maintenanceTitle: null, maintenanceMessage: null });
  }
});

// 404 Handler
app.use(notFound);

// Global Error Handler
app.use(errorHandler);

// Handle Unhandled Promise Rejections
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! 💥');
  console.error(err);
  // Do not exit immediately; keep server alive for debugging
});

// Handle Uncaught Exceptions
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! 💥');
  console.error(err);
  // Do not exit immediately; keep server alive for debugging
});

// Initialize Server
const startServer = async () => {
  try {
    await connectDB();
    
    const server = app.listen(config.port, () => {
      console.log(`🚀 Server running on port ${config.port}`);
      console.log(`📍 Environment: ${config.nodeEnv}`);
      console.log(`🔗 Frontend URL: ${config.frontendUrl}`);
    });

    // Graceful Shutdown
    process.on('SIGTERM', () => {
      console.log('👋 SIGTERM received. Shutting down gracefully...');
      server.close(() => {
        console.log('💥 Process terminated!');
      });
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;