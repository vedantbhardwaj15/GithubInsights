const rabbitMQ = require('../config/queue');
class QueueService {
    async enqueueWebhookEvent(webhookEventId, eventType, payload){
        try{
            const message = {
                webhookEventId,
                eventType,
                payload,
                enqueuedAt: new Date().toISOString(),
                retryCount:0
            };

            const success = await rabbitMQ.publishToQueue('webhook.processing',message);

            if(success){
                console.log(`Enqueued webhook event: ${webhookEventId} (${eventType})`);
                return true;
            }else{
                throw new Error('Failed to publish message to queue');
            }
        }catch (error){
            console.error('Failed to enqueue webhook event:', error);
            throw error;
        }
    }

    async enqueueNotification(type, data){
        try{
            const message = {
                type,
                data,
                enqueuedAt: new Date().toISOString()
            };
            return await rabbitMQ.publishToQueue('notifications', message);
        } catch(error){
            console.error('Failed to enqueue notification:', error);
            throw error;
        }
    }
    isConnected(){
        return rabbitMQ.isConnected;
    }
}

module.exports = new QueueService();