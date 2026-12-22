require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');
const routes = require('./api/routes');
const documentsRouter = require('./api/documents');
const errorHandler = require('./middleware/errorHandler');
const app = express();
app.use(cors());
app.use(express.json());
app.get('/health', async (req, res, next) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'success', message: 'OpenJob API is running' });
  } catch (error) { next(error); }
});
app.use('/', routes);
app.use('/documents', documentsRouter);
app.use((req, res) => res.status(404).json({ status: 'failed', message: 'Endpoint tidak ditemukan.' }));
app.use(errorHandler);
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 3000);
if (require.main === module) app.listen(port, host, () => console.log(`OpenJob API berjalan di http://${host}:${port}`));
module.exports = app;