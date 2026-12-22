const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const db = require('../db');
const auth = require('../middleware/auth');
const { success } = require('../utils/response');

const router = express.Router();
const uploadDirectory = path.resolve(__dirname, '../../uploads/documents');
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const isPositiveId = (value) => /^[1-9]\\d*$/.test(String(value));

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    fs.mkdir(uploadDirectory, { recursive: true }, (error) => callback(error, uploadDirectory));
  },
  filename: (req, file, callback) => {
    callback(null, crypto.randomUUID() + '.pdf');
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (req, file, callback) => {
    const isPdf = file.mimetype === 'application/pdf'
      && path.extname(file.originalname).toLowerCase() === '.pdf';
    if (!isPdf) return callback(new Error('File is required and must be a PDF.'));
    callback(null, true);
  },
});

const handleUpload = (req, res, next) => {
  upload.single('document')(req, res, (error) => {
    if (!error) return next();
    const message = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
      ? 'File size must not exceed 5 MB.'
      : error.message || 'File is required and must be a PDF.';
    return res.status(400).json({ status: 'failed', message });
  });
};

const notFound = (res) => res.status(404).json({
  status: 'failed',
  message: 'Dokumen tidak ditemukan.',
});

router.post('/', auth, handleUpload, asyncRoute(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ status: 'failed', message: 'File is required.' });
  }

  const filePath = path.join(uploadDirectory, req.file.filename);
  const handle = await fs.promises.open(filePath, 'r');
  const signature = Buffer.alloc(5);
  try {
    await handle.read(signature, 0, 5, 0);
  } finally {
    await handle.close();
  }

  if (signature.toString('ascii') !== '%PDF-') {
    await fs.promises.unlink(filePath).catch(() => {});
    return res.status(400).json({
      status: 'failed',
      message: 'File is required and must be a valid PDF.',
    });
  }

  try {
    const result = await db.query(
      'INSERT INTO documents(user_id, filename, original_name, size) VALUES($1, $2, $3, $4) RETURNING id, filename, original_name, size',
      [req.user.id, req.file.filename, path.basename(req.file.originalname), req.file.size],
    );
    const document = result.rows[0];
    return success(res, 'Dokumen berhasil diunggah.', {
      documentId: String(document.id),
      filename: document.filename,
      originalName: document.original_name,
      size: document.size,
    }, 201);
  } catch (error) {
    await fs.promises.unlink(filePath).catch(() => {});
    throw error;
  }
}));

router.get('/', asyncRoute(async (req, res) => {
  const result = await db.query(
    'SELECT id, filename, original_name AS "originalName", size, created_at FROM documents ORDER BY id DESC',
  );
  const documents = result.rows.map((document) => ({
    ...document,
    id: String(document.id),
  }));
  success(res, 'Daftar dokumen.', { documents });
}));

router.get('/:id', asyncRoute(async (req, res, next) => {
  if (!isPositiveId(req.params.id)) return notFound(res);
  const result = await db.query(
    'SELECT filename, original_name FROM documents WHERE id::text = $1',
    [req.params.id],
  );
  if (!result.rowCount) return notFound(res);

  const document = result.rows[0];
  const filePath = path.join(uploadDirectory, path.basename(document.filename));
  if (!fs.existsSync(filePath)) return notFound(res);

  const safeName = path.basename(document.original_name).replace(/[\r\n"]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename="' + safeName + '"');
  return res.sendFile(filePath, (error) => {
    if (error && !res.headersSent) next(error);
  });
}));

router.delete('/:id', auth, asyncRoute(async (req, res) => {
  if (!isPositiveId(req.params.id)) return notFound(res);
  const result = await db.query(
    'DELETE FROM documents WHERE id::text = $1 RETURNING filename',
    [req.params.id],
  );
  if (!result.rowCount) return notFound(res);

  const filePath = path.join(uploadDirectory, path.basename(result.rows[0].filename));
  await fs.promises.unlink(filePath).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  return success(res, 'Dokumen berhasil dihapus.', null);
}));

module.exports = router;
