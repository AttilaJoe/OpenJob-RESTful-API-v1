# OpenJob RESTful API Versi 1

REST API platform pencarian lowongan kerja menggunakan Express.js, PostgreSQL, node-pg-migrate, Joi, dan JWT.

## Fitur
- Registrasi, login, refresh access token, dan logout dengan JWT.
- Public endpoints untuk users, companies, categories, dan jobs.
- CRUD companies, categories, dan jobs (protected).
- Pencarian jobs dengan `?title=` dan `?company-name=`.
- Lamaran pekerjaan dan bookmark.
- Protected profile: `/profile`, `/profile/applications`, `/profile/bookmarks`.
- Validasi Joi, middleware autentikasi, error handler, relasi PostgreSQL, dan unique constraints.

## Instalasi
1. Gunakan Node.js 18+ dan PostgreSQL 13+.
2. Untuk pengujian dari kondisi awal, gunakan database PostgreSQL baru/kosong. Migration dibuat menggunakan CLI `node-pg-migrate` dan setiap tabel memiliki file migration terpisah.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env`, lalu isi kredensial PostgreSQL dan secret JWT.
5. Buat database sesuai `PGDATABASE`.
6. Jalankan `npm run migrate:up`.
7. Jalankan server dengan `npm run start:dev` (default port 3000).

## Environment variables
`PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGHOST`, `PGPORT`, `HOST`, `PORT`, `ACCESS_TOKEN_KEY`, `REFRESH_TOKEN_KEY`.
Jangan commit `.env`.

## Authentication
Protected endpoints memakai `Authorization: Bearer <access_token>`. Access token berlaku 3 jam. Refresh token berlaku 30 hari, disimpan di tabel `refresh_tokens`, dan diverifikasi dengan `REFRESH_TOKEN_KEY`.

## Job search
- `GET /jobs?title=frontend`
- `GET /jobs?company-name=Dicoding`
- Kedua parameter dapat digunakan bersamaan.

## Postman
Import `postman/OpenJob-RESTful-API-v1.postman_collection.json`. Jalankan request sesuai urutan dan isi collection variables.

## ERD
Lihat [ERD-OpenJob-versi-1.png](docs/ERD-OpenJob-versi-1.png).
