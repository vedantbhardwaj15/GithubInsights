const webhookIngestionService = require('../services/webhookIngestionService');
const receiveWebhook = async (req, res) => {
    try{
        console.log ('Webhook request received');
        const result = await webhookIngestionService.ingestWebhook(req.headers, req.body);

        const statusCode = result.isDuplicate ? 200:201;

        res.status(statusCode).json({
            success: result.success,
            message: result.message,
            data: {
                eventId: result.eventId,
                eventType: result.eventType,
                isDuplicate: result.isDuplicate
            },
            timestamp: new Date().toISOString()
        });
    } catch (error){
        console.error('Webhook controller error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to process webhook',
            message: process.env.NODE_ENV === 'developemt' ? error.message : 'Internal server error',
            timestamp: new Date().toISOString()
        });
    }
};

module.exports = { receiveWebhook};