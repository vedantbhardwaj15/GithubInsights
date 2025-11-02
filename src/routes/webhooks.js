const express = require('express');
const { receiveWebhook } = require('../controllers/webhookController');
const { skipSignatureInDev } = require('../middleware/signature');

const router = express.Router();
router.post('/github', skipSignatureInDev, receiveWebhook);

module.exports = router;