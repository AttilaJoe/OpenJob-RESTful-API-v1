require('dotenv').config();

const amqp = require('amqplib');
const nodemailer = require('nodemailer');
const db = require('../db');
const { QUEUE_NAME } = require('../services/rabbitmq');

const getConnectionUrl = () => {
  const host = process.env.RABBITMQ_HOST;
  if (!host) throw new Error('RABBITMQ_HOST belum dikonfigurasi.');
  if (/^amqps?:\/\//i.test(host)) return host;

  const user = encodeURIComponent(process.env.RABBITMQ_USER || 'guest');
  const password = encodeURIComponent(process.env.RABBITMQ_PASSWORD || 'guest');
  const port = process.env.RABBITMQ_PORT || '5672';
  return 'amqp://' + user + ':' + password + '@' + host + ':' + port;
};

const createMailer = () => {
  const host = process.env.MAIL_HOST;
  if (!host) throw new Error('MAIL_HOST belum dikonfigurasi.');

  const port = Number(process.env.MAIL_PORT || 587);
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASSWORD,
    },
  });
};

const sendApplicationNotification = async (applicationId, mailer) => {
  const result = await db.query(
    'SELECT a.id, a.created_at, applicant.name AS applicant_name, applicant.email AS applicant_email, ' +
    'owner.name AS owner_name, owner.email AS owner_email, j.title AS job_title ' +
    'FROM applications a ' +
    'JOIN users applicant ON applicant.id = a.user_id ' +
    'JOIN jobs j ON j.id = a.job_id ' +
    'JOIN companies c ON c.id = j.company_id ' +
    'LEFT JOIN users owner ON owner.id = c.user_id ' +
    'WHERE a.id = $1',
    [applicationId],
  );

  if (!result.rowCount) {
    throw new Error('Lamaran ' + applicationId + ' tidak ditemukan.');
  }

  const application = result.rows[0];
  if (!application.owner_email) {
    console.warn('Notifikasi dilewati: pemilik perusahaan untuk lamaran ' + applicationId + ' tidak memiliki email.');
    return;
  }

  const applicationDate = new Date(application.created_at).toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  });

  await mailer.sendMail({
    from: process.env.MAIL_USER,
    to: application.owner_email,
    subject: 'Lamaran baru untuk lowongan ' + application.job_title,
    text:
      'Halo ' + (application.owner_name || 'Pemilik Perusahaan') + ',\n\n' +
      'Ada lamaran baru untuk lowongan ' + application.job_title + '.\n\n' +
      'Nama pelamar: ' + application.applicant_name + '\n' +
      'Email pelamar: ' + application.applicant_email + '\n' +
      'Tanggal lamaran: ' + applicationDate + '\n\n' +
      'Silakan masuk ke OpenJob untuk meninjau lamaran tersebut.',
  });
};

const start = async () => {
  const connection = await amqp.connect(getConnectionUrl());
  const channel = await connection.createChannel();
  await channel.assertQueue(QUEUE_NAME, { durable: true });
  channel.prefetch(1);

  const mailer = createMailer();
  console.log('Application notification worker aktif. Queue:', QUEUE_NAME);

  await channel.consume(QUEUE_NAME, async (message) => {
    if (!message) return;

    try {
      const payload = JSON.parse(message.content.toString());
      if (!payload.application_id) throw new Error('Payload application_id tidak valid.');

      await sendApplicationNotification(payload.application_id, mailer);
      channel.ack(message);
    } catch (error) {
      console.error('Gagal memproses notifikasi lamaran:', error);
      channel.nack(message, false, true);
    }
  });

  const shutdown = async () => {
    await channel.close().catch(() => {});
    await connection.close().catch(() => {});
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
};

start().catch((error) => {
  console.error('Application notification worker gagal dijalankan:', error);
  process.exit(1);
});
