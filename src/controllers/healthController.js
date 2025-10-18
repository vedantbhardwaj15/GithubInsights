// src/controllers/healthController.js
const { PrismaClient } = require('../generated/prisma');
const queueService = require('../services/queueService');

const prisma = new PrismaClient();

const healthCheck = async (req, res) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    const dbStatus = 'connected';

    // Check queue connection
    const queueStatus = queueService.isConnected() ? 'connected' : 'disconnected';

    const overallStatus = dbStatus === 'connected' && queueStatus === 'connected' 
      ? 'healthy' 
      : 'degraded';

    res.status(200).json({
      status: overallStatus,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0',
      services: {
        database: dbStatus,
        queue: queueStatus
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
};

const apiInfo = (req, res) => {
  res.json({
    message: 'GitHub Webhook Platform API',
    version: '1.0.0',
    endpoints: [
      'GET /health - Health check',
      'GET / - API info',
      'POST /webhook/github - GitHub webhook endpoint'
    ]
  });
};

module.exports = {
  healthCheck,
  apiInfo
};