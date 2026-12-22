const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const validate = require('../middleware/validate');
const auth = require('../middleware/auth');
const v = require('../validators');
const { success } = require('../utils/response');

const router = express.Router();
router.use('/documents', require('./documents'));
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const isPositiveId = (value) => /^[1-9]\d*$/.test(String(value));
const publicRow = (row) => {
  if (!row) return row;
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [
    key, (key === 'id' || key.endsWith('_id')) && value !== null ? String(value) : value,
  ]));
};
const publicRows = (rows) => rows.map(publicRow);
const notFound = (res, message = 'Data tidak ditemukan.') => res.status(404).json({ status: 'failed', message });
const validateResourceId = (req, res, next) => {
  if (!isPositiveId(req.params.id)) return notFound(res);
  next();
};
const badRequest = (res, message = 'Data tidak valid.') => res.status(400).json({ status: 'failed', message });
const queryRows = async (sql, params = []) => (await db.query(sql, params)).rows;

router.post('/users', validate(v.register), asyncRoute(async (req, res) => {
  const { name, email, password, role = 'jobseeker' } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);
  const rows = await queryRows(
    'INSERT INTO users(name, email, password, role) VALUES($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
    [name, email, passwordHash, role],
  );
  success(res, 'Registrasi berhasil.', publicRow(rows[0]), 201);
}));
router.get('/users', asyncRoute(async (req, res) => {
  const rows = await queryRows('SELECT id, name, email, role, created_at FROM users ORDER BY id');
  success(res, 'Daftar users.', { users: publicRows(rows) });
}));
router.get('/users/:id', asyncRoute(async (req, res) => {
  const rows = await queryRows(
    'SELECT id, name, email, role, created_at FROM users WHERE id::text = $1',
    [req.params.id],
  );
  if (!rows.length) return notFound(res, 'User tidak ditemukan.');
  success(res, 'Profil pengguna.', publicRow(rows[0]));
}));

const resources = {
  companies: { table: 'companies', key: 'companies', schema: v.company, columns: ['name', 'description', 'website', 'location'] },
  categories: { table: 'categories', key: 'categories', schema: v.category, columns: ['name'] },
};
Object.entries(resources).forEach(([path, config]) => {
  const table = config.table;
  router.get('/' + path, asyncRoute(async (req, res) => {
    const rows = await queryRows('SELECT * FROM ' + table + ' ORDER BY id');
    success(res, 'Daftar ' + path + '.', { [config.key]: publicRows(rows) });
  }));
  router.get('/' + path + '/:id', asyncRoute(async (req, res) => {
    if (!isPositiveId(req.params.id)) return notFound(res);
    const rows = await queryRows('SELECT * FROM ' + table + ' WHERE id::text = $1', [req.params.id]);
    if (!rows.length) return notFound(res);
    success(res, 'Detail ' + path + '.', publicRow(rows[0]));
  }));
  router.post('/' + path, auth, validate(config.schema), asyncRoute(async (req, res) => {
    const keys = config.columns.filter((key) => req.body[key] !== undefined);
    const values = keys.map((key) => req.body[key]);
    const placeholders = keys.map((_, i) => '$' + (i + 1)).join(', ');
    const rows = await queryRows(
      'INSERT INTO ' + table + ' (' + keys.join(', ') + ') VALUES (' + placeholders + ') RETURNING *',
      values,
    );
    success(res, path + ' berhasil ditambahkan.', publicRow(rows[0]), 201);
  }));
  router.put('/' + path + '/:id', auth, validateResourceId, validate(config.schema), asyncRoute(async (req, res) => {
    const keys = config.columns.filter((key) => req.body[key] !== undefined);
    if (!keys.length) return badRequest(res, 'Tidak ada data yang diperbarui.');
    const values = keys.map((key) => req.body[key]);
    const assignments = keys.map((key, i) => key + ' = $' + (i + 1)).join(', ');
    const rows = await queryRows(
      'UPDATE ' + table + ' SET ' + assignments + ' WHERE id::text = $' + (keys.length + 1) + ' RETURNING *',
      [...values, req.params.id],
    );
    if (!rows.length) return notFound(res);
    success(res, path + ' berhasil diperbarui.', publicRow(rows[0]));
  }));
  router.delete('/' + path + '/:id', auth, asyncRoute(async (req, res) => {
    if (!isPositiveId(req.params.id)) return notFound(res);
    const rows = await queryRows('DELETE FROM ' + table + ' WHERE id::text = $1 RETURNING id', [req.params.id]);
    if (!rows.length) return notFound(res);
    success(res, path + ' berhasil dihapus.', null);
  }));
});

router.post('/authentications', validate(v.login), asyncRoute(async (req, res) => {
  const rows = await queryRows('SELECT * FROM users WHERE email = $1', [req.body.email]);
  if (!rows.length || !(await bcrypt.compare(req.body.password, rows[0].password))) {
    return res.status(401).json({ status: 'failed', message: 'Email atau password salah.' });
  }
  const user = rows[0];
  const accessToken = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_KEY, { expiresIn: '3h' });
  const refreshToken = jwt.sign({ id: user.id }, process.env.REFRESH_TOKEN_KEY, { expiresIn: '30d' });
  await db.query('INSERT INTO refresh_tokens(token, user_id) VALUES($1, $2)', [refreshToken, user.id]);
  success(res, 'Login berhasil.', { accessToken, refreshToken });
}));
router.put('/authentications', validate(v.refresh), asyncRoute(async (req, res) => {
  const stored = await queryRows('SELECT * FROM refresh_tokens WHERE token = $1', [req.body.refreshToken]);
  if (!stored.length) return badRequest(res, 'Refresh token tidak terdaftar atau tidak valid.');
  let payload;
  try {
    payload = jwt.verify(req.body.refreshToken, process.env.REFRESH_TOKEN_KEY);
  } catch (error) {
    return badRequest(res, 'Refresh token tidak valid atau kedaluwarsa.');
  }
  const accessToken = jwt.sign({ id: payload.id }, process.env.ACCESS_TOKEN_KEY, { expiresIn: '3h' });
  success(res, 'Access token berhasil diperbarui.', { accessToken });
}));
router.delete('/authentications', auth, validate(v.refresh), asyncRoute(async (req, res) => {
  const rows = await queryRows(
    'DELETE FROM refresh_tokens WHERE token = $1 RETURNING id',
    [req.body.refreshToken],
  );
  if (!rows.length) return badRequest(res, 'Refresh token tidak terdaftar atau tidak valid.');
  success(res, 'Logout berhasil.', null);
}));

router.get('/jobs', asyncRoute(async (req, res) => {
  const conditions = [];
  const params = [];
  if (req.query.title) {
    params.push('%' + req.query.title + '%');
    conditions.push('j.title ILIKE $' + params.length);
  }
  if (req.query['company-name']) {
    params.push('%' + req.query['company-name'] + '%');
    conditions.push('c.name ILIKE $' + params.length);
  }
  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const rows = await queryRows(
    'SELECT j.*, j.employment_type AS job_type, j.location AS location_city, c.name AS company_name, cat.name AS category_name ' +
    'FROM jobs j JOIN companies c ON c.id = j.company_id JOIN categories cat ON cat.id = j.category_id ' +
    where + ' ORDER BY j.id DESC',
    params,
  );
  success(res, 'Daftar lowongan pekerjaan.', { jobs: publicRows(rows) });
}));
router.get('/jobs/company/:companyId', asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.companyId)) return success(res, 'Lowongan berdasarkan perusahaan.', { jobs: [] });
  const rows = await queryRows('SELECT * FROM jobs WHERE company_id = $1 ORDER BY id DESC', [req.params.companyId]);
  success(res, 'Lowongan berdasarkan perusahaan.', { jobs: publicRows(rows) });
}));
router.get('/jobs/category/:categoryId', asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.categoryId)) return success(res, 'Lowongan berdasarkan kategori.', { jobs: [] });
  const rows = await queryRows('SELECT * FROM jobs WHERE category_id = $1 ORDER BY id DESC', [req.params.categoryId]);
  success(res, 'Lowongan berdasarkan kategori.', { jobs: publicRows(rows) });
}));
const saveJob = async (req, res, update) => {
  const body = req.body;
  const values = [
    body.company_id, body.category_id, body.title, body.description,
    body.location_city ?? body.location ?? null,
    body.job_type ?? body.employment_type ?? null,
    body.salary_min ?? null, body.salary_max ?? null, body.deadline ?? null,
  ];
  if (update) {
    const rows = await queryRows(
      'UPDATE jobs SET company_id=$1, category_id=$2, title=$3, description=$4, location=$5, employment_type=$6, salary_min=$7, salary_max=$8, deadline=$9 WHERE id::text=$10 RETURNING *',
      [...values, req.params.id],
    );
    if (!rows.length) return notFound(res, 'Lowongan tidak ditemukan.');
    return success(res, 'Lowongan berhasil diperbarui.', publicRow({ ...rows[0], job_type: rows[0].employment_type, location_city: rows[0].location }));
  }
  const rows = await queryRows(
    'INSERT INTO jobs(company_id, category_id, title, description, location, employment_type, salary_min, salary_max, deadline) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *',
    values,
  );
  return success(res, 'Lowongan berhasil dibuat.', publicRow({ ...rows[0], job_type: rows[0].employment_type, location_city: rows[0].location }), 201);
};
router.post('/jobs', auth, validate(v.job), asyncRoute((req, res) => saveJob(req, res, false)));
router.put('/jobs/:id', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.id)) return notFound(res, 'Lowongan tidak ditemukan.');
  const result = v.job.validate(req.body, { abortEarly: false, stripUnknown: true, convert: true });
  if (result.error) return badRequest(res, result.error.details.map((item) => item.message).join(', '));
  req.body = result.value;
  return saveJob(req, res, true);
}));
router.get('/jobs/:id', asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.id)) return notFound(res, 'Lowongan tidak ditemukan.');
  const rows = await queryRows(
    'SELECT j.*, j.employment_type AS job_type, j.location AS location_city, c.name AS company_name, cat.name AS category_name ' +
    'FROM jobs j JOIN companies c ON c.id=j.company_id JOIN categories cat ON cat.id=j.category_id WHERE j.id::text=$1',
    [req.params.id],
  );
  if (!rows.length) return notFound(res, 'Lowongan tidak ditemukan.');
  success(res, 'Detail lowongan.', publicRow(rows[0]));
}));
router.delete('/jobs/:id', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.id)) return notFound(res, 'Lowongan tidak ditemukan.');
  const rows = await queryRows('DELETE FROM jobs WHERE id::text=$1 RETURNING id', [req.params.id]);
  if (!rows.length) return notFound(res, 'Lowongan tidak ditemukan.');
  success(res, 'Lowongan berhasil dihapus.', null);
}));

router.get('/profile', auth, (req, res) => success(res, 'Profil pengguna yang sedang login.', publicRow(req.user)));
router.get('/profile/applications', auth, asyncRoute(async (req, res) => {
  const rows = await queryRows(
    'SELECT a.*, j.title, j.location, c.name AS company_name FROM applications a ' +
    'JOIN jobs j ON j.id=a.job_id JOIN companies c ON c.id=j.company_id WHERE a.user_id=$1 ORDER BY a.id DESC',
    [req.user.id],
  );
  success(res, 'Daftar lamaran saya.', { applications: publicRows(rows) });
}));
router.get('/profile/bookmarks', auth, asyncRoute(async (req, res) => {
  const rows = await queryRows(
    'SELECT b.id, b.created_at, b.user_id, b.job_id, j.title, j.location, c.name AS company_name ' +
    'FROM bookmarks b JOIN jobs j ON j.id=b.job_id JOIN companies c ON c.id=j.company_id WHERE b.user_id=$1 ORDER BY b.id DESC',
    [req.user.id],
  );
  success(res, 'Daftar bookmark saya.', { bookmarks: publicRows(rows) });
}));

router.post('/applications', auth, validate(v.application), asyncRoute(async (req, res) => {
  const rows = await queryRows(
    'INSERT INTO applications(user_id, job_id, cover_letter, status) VALUES($1,$2,$3,$4) RETURNING *',
    [req.user.id, req.body.job_id, req.body.cover_letter ?? null, req.body.status ?? 'pending'],
  );
  success(res, 'Lamaran berhasil dikirim.', publicRow(rows[0]), 201);
}));
router.get('/applications', auth, asyncRoute(async (req, res) => {
  const rows = await queryRows('SELECT * FROM applications ORDER BY id DESC');
  success(res, 'Semua lamaran.', { applications: publicRows(rows) });
}));
router.get('/applications/user/:userId', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.userId)) return success(res, 'Lamaran berdasarkan pengguna.', { applications: [] });
  const rows = await queryRows('SELECT * FROM applications WHERE user_id=$1 ORDER BY id DESC', [req.params.userId]);
  success(res, 'Lamaran berdasarkan pengguna.', { applications: publicRows(rows) });
}));
router.get('/applications/job/:jobId', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.jobId)) return success(res, 'Lamaran berdasarkan lowongan.', { applications: [] });
  const rows = await queryRows('SELECT * FROM applications WHERE job_id=$1 ORDER BY id DESC', [req.params.jobId]);
  success(res, 'Lamaran berdasarkan lowongan.', { applications: publicRows(rows) });
}));
router.get('/applications/:id', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.id)) return notFound(res, 'Lamaran tidak ditemukan.');
  const rows = await queryRows('SELECT * FROM applications WHERE id::text=$1', [req.params.id]);
  if (!rows.length) return notFound(res, 'Lamaran tidak ditemukan.');
  success(res, 'Detail lamaran.', publicRow(rows[0]));
}));
router.put('/applications/:id', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.id)) return notFound(res, 'Lamaran tidak ditemukan.');
  const result = v.applicationStatus.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (result.error) return badRequest(res, result.error.details.map((item) => item.message).join(', '));
  const rows = await queryRows('UPDATE applications SET status=$1 WHERE id::text=$2 RETURNING *', [result.value.status, req.params.id]);
  if (!rows.length) return notFound(res, 'Lamaran tidak ditemukan.');
  success(res, 'Status lamaran diperbarui.', publicRow(rows[0]));
}));
router.delete('/applications/:id', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.id)) return notFound(res, 'Lamaran tidak ditemukan.');
  const rows = await queryRows('DELETE FROM applications WHERE id::text=$1 RETURNING id', [req.params.id]);
  if (!rows.length) return notFound(res, 'Lamaran tidak ditemukan.');
  success(res, 'Lamaran dihapus.', null);
}));

router.post('/jobs/:jobId/bookmark', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.jobId)) return notFound(res, 'Lowongan tidak ditemukan.');
  const rows = await queryRows('INSERT INTO bookmarks(user_id, job_id) VALUES($1,$2) RETURNING *', [req.user.id, req.params.jobId]);
  success(res, 'Lowongan disimpan.', publicRow(rows[0]), 201);
}));
router.get('/jobs/:jobId/bookmark/:id', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.jobId) || !isPositiveId(req.params.id)) return notFound(res, 'Bookmark tidak ditemukan.');
  const rows = await queryRows(
    'SELECT * FROM bookmarks WHERE id=$1 AND job_id=$2 AND user_id=$3',
    [req.params.id, req.params.jobId, req.user.id],
  );
  if (!rows.length) return notFound(res, 'Bookmark tidak ditemukan.');
  success(res, 'Detail bookmark.', publicRow(rows[0]));
}));
router.delete('/jobs/:jobId/bookmark', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.jobId)) return notFound(res, 'Bookmark tidak ditemukan.');
  const rows = await queryRows('DELETE FROM bookmarks WHERE job_id=$1 AND user_id=$2 RETURNING id', [req.params.jobId, req.user.id]);
  if (!rows.length) return notFound(res, 'Bookmark tidak ditemukan.');
  success(res, 'Bookmark dihapus.', null);
}));
router.get('/bookmarks', auth, asyncRoute(async (req, res) => {
  const rows = await queryRows(
    'SELECT b.*, j.title, j.location, c.name AS company_name FROM bookmarks b ' +
    'JOIN jobs j ON j.id=b.job_id JOIN companies c ON c.id=j.company_id WHERE b.user_id=$1 ORDER BY b.id DESC',
    [req.user.id],
  );
  success(res, 'Daftar bookmark.', { bookmarks: publicRows(rows) });
}));

module.exports = router;
