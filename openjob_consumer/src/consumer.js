require('dotenv').config();

const amqp = require('amqplib');
const ApplicationService = require('./ApplicationService');
const MailSender = require('./MailSender');
const Listener = require('./Listener');
const db = require('./db');

const QUEUE_NAME = 'openjob.application.created';

const getConnectionUrl = () => {
  const host = process.env.RABBITMQ_HOST;
  if (!host) {
    throw new Error('RABBITMQ_HOST belum dikonfigurasi pada openjob_consumer/.env.');
  }

  if (/^amqps?:\\/\\//i.test(host)) return host;

  const user = encodeURIComponent(process.env.RABBITMQ_USER || 'guest');
  const password = encodeURIComponent(process.env.RABBITMQ_PASSWORD || 'guest');
  const port = process.env.RABBITMQ_PORT || '5672';
  return 'amqp://' + user + ':' + password + '@' + host + ':' + port;
};

const start = async () => {
  const connection = await amqp.connect(getConnectionUrl());
  const channel = await connection.createChannel();

  await channel.assertQueue(QUEUE_NAME, { durable: true });
  channel.prefetch(1);

  const applicationService = new ApplicationService();
  const mailSender = new MailSender();
  const listener = new Listener(applicationService, mailSender);

  await channel.consume(QUEUE_NAME, (message) => listener.listen(message, channel), {
    noAck: false,
  });

  console.log('OpenJob Consumer aktif. Menunggu pesan pada queue:', QUEUE_NAME);

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log('Menghentikan OpenJob Consumer...');

    await channel.close().catch(() => {});
    await connection.close().catch(() => {});
    await db.close().catch(() => {});
    process.exit(0);
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
};

start().catch(async (error) => {
  console.error('OpenJob Consumer gagal dijalankan:', error.message);
  await db.close().catch(() => {});
  process.exit(1);
});
