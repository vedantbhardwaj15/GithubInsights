const express = require('express');
const router = express.Router();
const healthController = require('../controllers/healthController');

// Define the routes and associate them with controller methods
router.get('/health', healthController.healthCheck);  // Health check endpoint
router.get('/', healthController.apiInfo);           // API info endpoint

module.exports = router;
