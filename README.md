# OpenJob RESTful API Versi 2

REST API platform pencarian lowongan kerja menggunakan Express.js, PostgreSQL, Redis, RabbitMQ, Multer, Nodemailer, Joi, dan JWT.

## Fitur

- Registrasi, login, refresh access token, dan logout dengan JWT.
- CRUD users, companies, categories, jobs, applications, dan bookmarks sesuai endpoint yang tersedia.
- Upload dokumen PDF menggunakan Multer, batas 5 MB, validasi MIME type, ekstensi, dan signature PDF.
- Penyimpanan metadata dokumen di PostgreSQL serta endpoint daftar, lihat/unduh, dan hapus dokumen.
- Redis cache untuk detail company, user, application, daftar lamaran per user/job, dan bookmark; TTL cache 1 jam.
- Cache invalidation setelah perubahan company, user, application, dan bookmark.
- RabbitMQ untuk mengirim event lamaran secara asynchronous.
- Worker RabbitMQ mengirim email notifikasi kepada pemilik perusahaan/lowongan menggunakan Nodemailer.
- Validasi Joi, middleware autentikasi, error handler, relasi PostgreSQL, dan unique constraints.

## Persiapan

Gunakan Node.js 18+ dan PostgreSQL 13+. Siapkan juga Redis, RabbitMQ, dan akun SMTP yang dapat mengirim email.

1. Jalankan PostgreSQL, Redis, dan RabbitMQ.
2. Buat database sesuai nilai `PGDATABASE`.
3. Salin `.env.example` menjadi `.env`, lalu isi seluruh konfigurasi PostgreSQL, JWT, Redis, RabbitMQ, dan SMTP. Jangan commit file `.env`.
4. Jalankan `npm install`.
5. Jalankan migration dengan `npm run migrate:up`.
6. Jalankan API dengan `npm run start:dev`.
7. Buka terminal kedua dan jalankan worker notifikasi dengan `npm run worker:applications`.

API secara default berjalan pada port 3000. Worker harus tetap aktif agar pesan RabbitMQ diproses dan email notifikasi dikirim.

## Environment variables

- PostgreSQL: `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGHOST`, `PGPORT`.
- API/JWT: `HOST`, `PORT`, `ACCESS_TOKEN_KEY`, `REFRESH_TOKEN_KEY`.
- Redis: `REDIS_HOST` (opsional `REDIS_PORT`, default 6379).
- RabbitMQ: `RABBITMQ_HOST`, `RABBITMQ_PORT`, `RABBITMQ_USER`, `RABBITMQ_PASSWORD`.
- SMTP: `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD`.

Jangan memasukkan kredensial asli ke repository.

## Authentication

Protected endpoints memakai `Authorization: Bearer <access_token>`. Access token berlaku 3 jam. Refresh token berlaku 30 hari dan disimpan di tabel `refresh_tokens`.

## Job search

- `GET /jobs?title=frontend`
- `GET /jobs?company-name=Dicoding`
- Kedua parameter dapat digunakan bersamaan.

## Documents

Endpoint dokumen berada di `/documents`. Upload menggunakan multipart form-data dengan nama field `document`. Hanya PDF valid dengan ukuran maksimal 5 MB yang diterima. File disimpan di folder `uploads/documents` dan metadata disimpan di PostgreSQL.

## Redis cache

TTL cache adalah 3600 detik (1 jam). Respons cache hit menyertakan header `X-Data-Source: cache`; cache miss menyertakan `X-Data-Source: database`.

## RabbitMQ notification

Saat lamaran berhasil dibuat, API menerbitkan pesan dengan payload `{ "application_id": "<id>" }`. Worker mengambil detail lamaran dan pemilik lowongan dari PostgreSQL, lalu mengirim notifikasi ke email pemilik yang terdaftar di database.

## Postman

Import Collection V2 dan Environment dari folder `postman`. Pilih Environment `OpenJob API`, pastikan port sesuai, dan pilih file PDF lokal pada request upload dokumen valid sebelum menjalankan Collection.
