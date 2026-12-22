const amqp = require('amqplib');

const QUEUE_NAME = 'openjob.application.created';
let connectionPromise;
let channelPromise;

const getConnectionUrl = () => {
  const host = process.env.RABBITMQ_HOST;
  if (!host) throw new Error('RABBITMQ_HOST belum dikonfigurasi.');

  if (/^amqps?:\/\//i.test(host)) return host;

  const user = encodeURIComponent(process.env.RABBITMQ_USER || 'guest');
  const password = encodeURIComponent(process.env.RABBITMQ_PASSWORD || 'guest');
  const port = process.env.RABBITMQ_PORT || '5672';
  return 'amqp://' + user + ':' + password + '@' + host + ':' + port;
};

const getChannel = async () => {
  if (!connectionPromise) {
    connectionPromise = amqp.connect(getConnectionUrl()).catch((error) => {
      connectionPromise = null;
      channelPromise = null;
      throw error;
    });
  }

  const connection = await connectionPromise;
  if (!channelPromise) {
    channelPromise = connection.createConfirmChannel().then(async (channel) => {
      await channel.assertQueue(QUEUE_NAME, { durable: true });
      return channel;
    }).catch((error) => {
      channelPromise = null;
      throw error;
    });
  }
  return channelPromise;
};

exports.QUEUE_NAME = QUEUE_NAME;

exports.publishApplicationCreated = async (applicationId) => {
  const channel = await getChannel();
  const payload = Buffer.from(JSON.stringify({ application_id: String(applicationId) }));

  await new Promise((resolve, reject) => {
    channel.sendToQueue(QUEUE_NAME, payload, { persistent: true }, (error) => {
      if (error) return reject(error);
      resolve();
    });
  });
};
