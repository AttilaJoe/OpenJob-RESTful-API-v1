const jwt = require('jsonwebtoken');
const db = require('../db');

module.exports = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      status: 'failed',
      message: 'Access token diperlukan.',
    });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.ACCESS_TOKEN_KEY);
  } catch (error) {
    return res.status(401).json({
      status: 'failed',
      message: 'Access token tidak valid atau kedaluwarsa.',
    });
  }

  try {
    const result = await db.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [payload.id],
    );

    if (!result.rowCount) {
      return res.status(401).json({
        status: 'failed',
        message: 'Pengguna tidak ditemukan.',
      });
    }

    req.user = result.rows[0];
    return next();
  } catch (error) {
    return next(error);
  }
};
