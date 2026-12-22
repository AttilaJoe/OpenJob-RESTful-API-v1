class Listener {
  constructor(applicationService, mailSender) {
    this._applicationService = applicationService;
    this._mailSender = mailSender;
    this.listen = this.listen.bind(this);
  }

  async listen(message, channel) {
    if (!message) return;

    try {
      const payload = JSON.parse(message.content.toString());
      const applicationId = payload.application_id;

      if (!applicationId || !/^[1-9]\\d*$/.test(String(applicationId))) {
        throw new Error('Payload application_id tidak valid.');
      }

      const application = await this._applicationService.getApplicationNotificationDetails(applicationId);

      if (!application.owner_email) {
        console.warn(
          'Notifikasi dilewati: pemilik perusahaan untuk lamaran ' + applicationId + ' tidak memiliki email.',
        );
        channel.ack(message);
        return;
      }

      await this._mailSender.sendApplicationNotification(application);
      console.log('Notifikasi lamaran ' + applicationId + ' berhasil dikirim.');
      channel.ack(message);
    } catch (error) {
      console.error('Gagal memproses pesan notifikasi lamaran:', error.message);
      // Requeue so a temporary database or SMTP failure can be retried.
      channel.nack(message, false, true);
    }
  }
}

module.exports = Listener;
