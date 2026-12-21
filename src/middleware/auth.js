const jwt = require('jsonwebtoken');
const db = require('../db');
module.exports = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return res.status(401).json({ status: 'failed', message: 'Access token diperlukan.' });
    const payload = jwt.verify(token, process.env.ACCESS_TOKEN_KEY);
    const result = await db.query('SELECT id, name, email, role FROM users WHERE id=$1', [payload.id]);
    if (!result.rowCount) return res.status(401).json({ status: 'failed', message: 'Pengguna tidak ditemukan.' });
    req.user = result.rows[0];
    next();
  } catch (err) { next(Object.assign(new Error('Access token tidak valid atau kedaluwarsa.'), { statusCode: 401 })); }
};