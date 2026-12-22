const db = require('./db');

class ApplicationService {
  async getApplicationNotificationDetails(applicationId) {
    const result = await db.query(
      'SELECT a.id, a.created_at, applicant.name AS applicant_name, applicant.email AS applicant_email, ' +
      'owner.name AS owner_name, owner.email AS owner_email, j.title AS job_title ' +
      'FROM applications a ' +
      'JOIN users applicant ON applicant.id = a.user_id ' +
      'JOIN jobs j ON j.id = a.job_id ' +
      'JOIN companies c ON c.id = j.company_id ' +
      'LEFT JOIN users owner ON owner.id = c.user_id ' +
      'WHERE a.id::text = $1',
      [String(applicationId)],
    );

    if (!result.rowCount) {
      throw new Error('Lamaran ' + applicationId + ' tidak ditemukan.');
    }

    return result.rows[0];
  }
}

module.exports = ApplicationService;
