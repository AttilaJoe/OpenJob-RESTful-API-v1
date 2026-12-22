module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const status = err.statusCode || (err.code === '23505' ? 409 : err.code === '23503' ? 400 : 500);
  const message = err.code === '23505'
    ? 'Data sudah tersedia.'
    : err.code === '23503'
      ? 'Relasi data tidak valid atau masih digunakan.'
      : (status === 500 ? 'Terjadi kesalahan pada server.' : err.message);

  if (status === 500) console.error(err);
  res.status(status).json({ status: 'failed', message });
};
