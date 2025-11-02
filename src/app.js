const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const PORT = process.env.PORT || 3000;
const { PrismaClient } = require('./generated/prisma');
const rabbitMQ = require('./config/queue');
require('dotenv').config();
const routes = require('./routes');

// Import routes
const mainRoutes = require('./routes/index.js');
const webhookRoutes = require('./routes/webhooks.js');

const app = express();
const prisma = new PrismaClient();

// Test database connection
const connectDB = async () => {
  try {
    await prisma.$connect();
    console.log('Database connected successfully (Prisma)');
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
};

// Initialize RabbitMQ connection
const connectQueue = async () => {
  try {
    await rabbitMQ.connect();
  } catch (error) {
    console.error('RabbitMQ connection failed:', error.message);
    // Don't exit - allow app to run in degraded mode
    console.warn('Running in degraded mode without queue');
  }
};

// Initialize all connections
const initializeServices = async () => {
  await connectDB();
  await connectQueue();
};
initializeServices();

// Middleware setup
app.use(helmet()); //security headers
app.use(cors());
app.use(morgan('combined')); //request logging
app.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
// app.use(bodyParser.json());
// app.use(bodyParser.urlencoded({ extended: true }));

// Routes
app.use('/', mainRoutes);
app.use('/webhook', webhookRoutes);

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Graceful shutdown...');
  await prisma.$disconnect();
  process.exit(0);
});


// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;