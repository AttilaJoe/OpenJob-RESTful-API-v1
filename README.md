# OpenJob RESTful API Versi 2

REST API platform pencarian lowongan kerja menggunakan Express.js, PostgreSQL, Redis, RabbitMQ, Multer, Joi, dan JWT. Pemrosesan notifikasi RabbitMQ dijalankan oleh project terpisah di folder `openjob_consumer`.

## Fitur

- Registrasi, login, refresh access token, dan logout dengan JWT.
- CRUD users, companies, categories, jobs, applications, dan bookmarks sesuai endpoint yang tersedia.
- Upload dokumen PDF menggunakan Multer, batas 5 MB, validasi MIME type, ekstensi, dan signature PDF.
- Penyimpanan metadata dokumen di PostgreSQL serta endpoint daftar, lihat/unduh, dan hapus dokumen.
- Redis cache untuk detail company, user, application, daftar lamaran per user/job, dan bookmark; TTL cache 1 jam.
- Cache invalidation setelah perubahan company, user, application, dan bookmark.
- RabbitMQ publisher untuk menerbitkan event ketika lamaran berhasil dibuat.
- Project consumer terpisah di `openjob_consumer` untuk mengambil detail lamaran dan mengirim notifikasi email kepada pemilik perusahaan/lowongan.
- Validasi Joi, middleware autentikasi, error handler, relasi PostgreSQL, dan unique constraints.

## Menjalankan API

Gunakan Node.js 18+ dan PostgreSQL 13+. Siapkan juga Redis dan RabbitMQ.

1. Jalankan PostgreSQL, Redis, dan RabbitMQ.
2. Buat database sesuai nilai `PGDATABASE`.
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi PostgreSQL, JWT, Redis, dan RabbitMQ. Jangan commit file `.env`.
4. Jalankan `npm install` pada direktori project API.
5. Jalankan migration dengan `npm run migrate:up`.
6. Jalankan API dengan `npm run start:dev`.

## Menjalankan Consumer

Consumer adalah project independen dan memiliki `package.json` serta environment sendiri.

1. Masuk ke direktori `openjob_consumer`.
2. Salin `.env.example` menjadi `.env`.
3. Gunakan konfigurasi PostgreSQL yang menunjuk ke database yang sama dengan API.
4. Gunakan konfigurasi RabbitMQ yang menunjuk ke broker yang sama dengan API.
5. Isi konfigurasi SMTP.
6. Jalankan `npm install`, lalu `npm start`.

Jalankan API dan consumer sebagai dua proses terpisah. API menerbitkan pesan ke queue `openjob.application.created` dengan payload `{ "application_id": "<id>" }`. Consumer membaca pesan tersebut, mengambil data lamaran dari PostgreSQL, lalu mengirim email notifikasi. Consumer melakukan acknowledgement setelah pemrosesan berhasil.

## Environment variables API

- PostgreSQL: `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGHOST`, `PGPORT`.
- API/JWT: `HOST`, `PORT`, `ACCESS_TOKEN_KEY`, `REFRESH_TOKEN_KEY`.
- Redis: `REDIS_HOST` (opsional `REDIS_PORT`, default 6379).
- RabbitMQ: `RABBITMQ_HOST`, `RABBITMQ_PORT`, `RABBITMQ_USER`, `RABBITMQ_PASSWORD`.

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

TTL cache adalah 3600 detik (1 jam). Respons cache hit menyertakan header `X-Data-Source: cache`; cache miss menyertakan header `X-Data-Source: database`.

## Postman

Import Collection V2 dan Environment dari folder `postman`. Pilih Environment `OpenJob API`, pastikan port sesuai, dan pilih file PDF lokal pada request upload dokumen valid sebelum menjalankan Collection.
