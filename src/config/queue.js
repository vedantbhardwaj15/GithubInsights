const amqp = require('amqplib');
class RabbitMQConnection {
    constructor() { 
        this.connection = null; 
        this.channel = null;
        this.isConnected = false;
    }

    async connect() {
        try{
            console.log("Connecting to RabbitMQ...");

            this.connection  = await amqp.connect(process.env.RABBITMQ_URL);
            this.channel = await this.connection.createChannel();

            //setting up queues
            await this.setupQueues();
            
            this.isConnected = true;
            console.log("RabbitMQ connected successfully");

            //Handling connection closure
            this.connection.on('close', ()=>{
                console.log("RabbitMQ connection closed");
                this.isConnected = false;
            })
        }
        catch(error){
            console.log("RabbitMQ connection failed:", error.message);
            this.isConnected = false;
            throw error;
        }
    }

/* Parameters:
queueName: Name of the queue. 
options (optional):
durable: If true, queue survives broker restarts (recommended for production)
exclusive: If true, queue is only accessible by this connection
autoDelete: If true, queue is deleted when last consumer unsubscribes
arguments: Additional arguments for queue configuration (e.g., message TTL, max length)
*/
/**
 * | Type      | Description                                                        |
| --------- | ------------------------------------------------------------------ |
| `direct`  | Routes to queues **with a specific routing key**                   |
| `fanout`  | Routes to **all bound queues** (broadcast)                         |
| `topic`   | Routes based on **pattern matching** (`user.*`, `*.created`, etc.) |
| `headers` | Routes based on **message headers** (rarely used)                  |

 */
    async setupQueues() {
        await this.channel.assertQueue('webhook.processing', {
            durable: true,
            arguments: {   
                'x.dead-letter-exchange': 'webhook.dlx'
            }
        });

        //Dead letter queue for failed messages
        await this.channel.assertExchange('webhook.dlx', 'direct',{durable:true})
        await this.channel.assertQueue('webhook.failed', {durable: true});
        await this.channel.bindQueue('webhook.failed', 'webhook.dlx', '');
        //Now, when a message from webhook.processing is rejected or fails, it’s sent to webhook.dlx → routed to webhook.failed.
        console.log("Queues setup complete");
    }


    async publishToQueue(queueName, message){
        if(!this.connection){
            throw new Error('RabbitMQ not connected');
        }

        const messageBuffer = Buffer.from(JSON.stringify(message));

        return this.channel.sendToQueue(queueName, messageBuffer, {
            persistent: true, // Message survives restarting
            timestamp: Date.now()
        });
    }

    async close() { 
        if (this.connection) {
            await this.connection.close();
            this.isConnected = false;
            console.log('RabbitMQ connection closed gracefully');
        }
    }
}

const rabbitMQ = new RabbitMQConnection();
module.exports = rabbitMQ;
 