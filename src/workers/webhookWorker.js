const amqp = require('amqplib');
const WebhookProcessorService = require('../services/webhookProcessorService');
const webhookProcessorService = require('../services/webhookProcessorService');
require('dotenv').config();
class WebhookWorker {
    constructor(){
        this.connection = null;
        this.channel = null;
        this.isRunning = false;
        this.totalMessages = 500; 
        this.firstMessageReceivedAt = null; 
        this.messagesProcessed = 0; 
    }

    async start(){
        try{
            console.log('Starting webhook worker...');
            //connect to RabbitMQ
            this.connection = await amqp.connect(process.env.RABBITMQ_URL);
            this.channel = await this.connection.createChannel();
            await this.channel.prefetch(50) //  prefetch for no of message per time
            console.log('Worker is connect to RabbitMQ');
            console.log('Waiting for message req in webhook.processing queue..');
            this.isRunning = true;

            //start consuming messages
            this.channel.consume('webhook.processing', async(message)=>{
                if(message){
                    await this.handleMessage(message);
                }
            }, { noAck: false }); //manual ack

            this.connection.on('close', ()=>{
                console.log('RabbitMQ connection closed');
                this.isRunning = false;

                setTimeout(()=> this.start(), 5000); //retry after 5 sec
            });

            this.connection.on('error', (error) => {
                console.error('RabbitMQ connection error:', error);
            });
        }catch(error){
            console.error('Failed to start webhook worker:', error);
            setTimeout(()=>this.start(), 5000);
        }
    }

    async handleMessage(message){
        const startTime = Date.now();
        let messageData;
        try{
            if (!this.firstMessageReceivedAt) {
                this.firstMessageReceivedAt = Date.now();
            }
            messageData = JSON.parse(message.content.toString());
            const {webhookEventId, eventType, payload } = messageData;
            console.log(`Processing message: ${webhookEventId} (${eventType})`);
            //process the webhook event
            await webhookProcessorService.processWebhookEvent(
                webhookEventId,
                eventType,
                payload
            );
            //ack successful procesing
            this.channel.ack(message);

            const processingTime = Date.now() - startTime;
            console.log(`Message processed successfully in ${processingTime}ms`);
            
            this.messagesProcessed++;
            if (this.messagesProcessed === this.totalMessages) {
                const totalTime = Date.now() - this.firstMessageReceivedAt;
                console.log(`All ${this.totalMessages} messages processed in ${totalTime}ms`);
            }
        }catch(error){
            console.error('Error in processing the message',error);
            //check retry count
            const retryCount = messageData?.retryCount || 0;
            const maxRetries = 3;
            if(retryCount < maxRetries){
                console.log(`Requeuing message (retry ${retryCount + 1}/${maxRetries})`);
                messageData.retryCount = retryCount + 1;

                //Republish with updated retry account
                this.channel.sendToQueue(
                    'webhook.processing',
                    Buffer.from(JSON.stringify(messageData)),
                    {persistant: true}
                );

                //Ack og message
                this.channel.ack(message);
            }else{
                console.log('Max retries exceeded, sending to DLQ');
                this.channel.reject(message, false) //dont reque send to dlq
            }
        }
    }

    async stop(){
        try{
            console.log('Stopping worker..');
            this.isRunning = false;
            if(this.channel){
                await this.channel.close();
            }
            if(this.connection){
                await this.connection.close();
            }
            console.log('Worker stopped gracefully');
        }catch(error){
            console.error('Error stopping worker!', error);
        }
    }
}

const worker = new WebhookWorker();
// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n Received SIGINT, shutting down gracefully...');
  await worker.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n Received SIGTERM, shutting down gracefully...');
  await worker.stop();
  process.exit(0);
});

worker.start();

module.exports = worker;