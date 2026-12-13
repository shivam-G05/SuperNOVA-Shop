const amqplib = require('amqplib');



let channel, connection;


async function connect() {

    if (connection) return connection;

    try {
        connection = await amqplib.connect(process.env.RABBIT_URL);
        console.log('Connected to RabbitMQ');
        channel = await connection.createChannel();
    }
    catch (error) {
        console.error('Error connecting to RabbitMQ:', error);
    }

}


async function publishToQueue(queueName, data = {}) {
    if (!channel || !connection) await connect();

    await channel.assertQueue(queueName, {
        durable: true
    });

    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(data)));
    console.log('Message sent to queue:', queueName, data);
}


async function subscribeToQueue(queueName, callback) {

    if (!channel || !connection) await connect();

    await channel.assertQueue(queueName, {
        durable: true
    });

    channel.consume(queueName, async (msg) => {
        if (msg === null) return;
        try {
            const data = JSON.parse(msg.content.toString());
            await callback(data);
            channel.ack(msg);
        } catch (err) {
            // never let one bad message crash the whole service; drop it instead of re-queueing forever
            console.error('Consumer error on', queueName, '-', err.message);
            channel.nack(msg, false, false);
        }
    })

}





module.exports = {
    connect,
    channel,
    connection,
    publishToQueue,
    subscribeToQueue
}