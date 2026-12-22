const nodemailer = require('nodemailer');

class MailSender {
  constructor() {
    const host = process.env.MAIL_HOST;
    if (!host) {
      throw new Error('MAIL_HOST belum dikonfigurasi pada openjob_consumer/.env.');
    }

    const port = Number(process.env.MAIL_PORT || 587);
    const auth = process.env.MAIL_USER && process.env.MAIL_PASSWORD
      ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD }
      : undefined;

    this._transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      ...(auth ? { auth } : {}),
    });
  }

  sendApplicationNotification(application) {
    const applicationDate = new Date(application.created_at).toLocaleString('id-ID', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta',
    });

    return this._transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.MAIL_USER,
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
  }
}

module.exports = MailSender;
