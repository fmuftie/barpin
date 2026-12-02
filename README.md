# Pencarian Data — Next.js + Google Sheets CSV + Vercel Cron + Private Vercel Blob

Website publik untuk mencari data hanya berdasarkan `Nomor ID`. Google Sheet disinkronkan ke Private Vercel Blob setiap enam jam. Pencarian membaca snapshot JSON dari Blob, bukan Google Sheets.

## Fitur

- Pencarian exact match berdasarkan Nomor ID saja.
- Empat field hasil: Nomor ID, Nama, Gender, Departemen.
- Sinkronisasi otomatis pada 00:00, 06:00, 12:00, 18:00 UTC (07:00, 13:00, 19:00, 01:00 WIB).
- Snapshot cache disimpan di **Private Vercel Blob**.
- Jika sinkronisasi gagal, snapshot terakhir yang berhasil tetap ada.
- Endpoint cron dilindungi `CRON_SECRET`.
- Respons API menggunakan `Cache-Control: no-store`.
- Validasi header, jumlah kolom, format ID, dan ID duplikat.

## Peringatan privasi

Metode CSV export tanpa Google Sheets API membutuhkan tab/sheet yang dipublikasikan ke web sebagai CSV. Data di CSV tersebut dapat dibaca publik oleh siapa pun yang memperoleh URL. Jangan memublikasikan spreadsheet internal atau kolom yang tidak boleh diketahui publik. Buat spreadsheet/tab khusus dengan data yang memang boleh dipublikasikan.

Private Blob menjaga file cache agar tidak dapat diambil langsung oleh pengunjung. Namun data yang sengaja dikembalikan oleh endpoint pencarian tetap dapat dilihat oleh siapa pun yang mengetahui Nomor ID. Pencarian publik berdasarkan ID bukan kontrol akses yang kuat.

## 1. Siapkan Google Sheet

Buat tab khusus bernama `Data` dengan empat kolom, urutan persis:

| Nomor ID | Nama | Gender | Departemen |
|---|---|---|---|
| 10001 | Ahmad | Laki-laki | IT |
| 10002 | Siti | Perempuan | SDM |

Untuk CSV export, publikasikan tab yang memang sudah disanitasi:
1. Google Sheets → File → Share → Publish to web.
2. Pilih tab `Data`.
3. Pilih format `Comma-separated values (.csv)`.
4. Publish.
5. Bentuk URL export biasanya:
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/export?format=csv&gid=0`
6. Masukkan URL tersebut ke `GOOGLE_SHEET_CSV_URL`.

Header wajib persis `Nomor ID`, `Nama`, `Gender`, `Departemen`. CSV parser sudah menangani koma dan tanda kutip sesuai format CSV standar.

## 2. Buat Vercel Blob Private Store

1. Buka Vercel Dashboard → project → Storage.
2. Create Database → Blob.
3. Pilih akses **Private** (bukan Public).
4. Hubungkan store ke project.
5. Pastikan environment variable `BLOB_READ_WRITE_TOKEN` tersedia.
6. Private Blob memerlukan SDK `@vercel/blob` versi 2.3 atau lebih baru.

File cache menggunakan path `private-cache/employee-data.json`. Endpoint API mengambilnya melalui server menggunakan token; URL Blob tidak dikirim ke browser.

## 3. Environment variables

Salin `.env.example` menjadi `.env.local`, lalu isi:

```env
GOOGLE_SHEET_CSV_URL=https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/export?format=csv&gid=0
CRON_SECRET=hasil-openssl-rand-hex-32
BLOB_READ_WRITE_TOKEN=token-dari-vercel
```

Jangan gunakan prefix `NEXT_PUBLIC_` untuk variabel rahasia. Jangan commit `.env.local`.

## 4. Instalasi dan uji lokal

Gunakan Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Untuk menjalankan sinkronisasi lokal, kirim request:

```bash
curl -X GET http://localhost:3000/api/cron \
  -H "Authorization: Bearer ISI_CRON_SECRET"
```

Sebelum menjalankan, pastikan Private Blob token dan CSV URL sudah tersedia pada `.env.local`.

Uji pencarian dengan:

```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{"id":"10001"}'
```

Build:

```bash
npm run build
```

## 5. Deploy ke Vercel

1. Push project ke GitHub.
2. Import repository di Vercel.
3. Hubungkan Private Blob Store.
4. Tambahkan `GOOGLE_SHEET_CSV_URL` dan `CRON_SECRET` pada Project Settings → Environment Variables.
5. Pastikan `BLOB_READ_WRITE_TOKEN` terpasang dari integrasi Blob.
6. Deploy.

Setelah deploy, lakukan sinkronisasi awal:

```bash
curl -X GET https://NAMA-PROJECT.vercel.app/api/cron \
  -H "Authorization: Bearer ISI_CRON_SECRET"
```

Setelah respons `success: true`, website siap digunakan.

## 6. Cron setiap enam jam

`vercel.json` menjadwalkan cron pada `0 0,6,12,18 * * *` UTC:
- 07:00 WIB
- 13:00 WIB
- 19:00 WIB
- 01:00 WIB

Vercel Cron berjalan pada deployment Production. Periksa batas paket Vercel yang digunakan: jadwal enam jam membutuhkan paket yang mengizinkan frekuensi cron tersebut (umumnya Pro; Hobby membatasi cron menjadi paling sering sekali sehari). Lihat https://vercel.com/docs/cron-jobs.

## 7. Rate limiting dan keamanan

Kode memiliki limiter memori per serverless instance sebagai perlindungan best-effort. Ini **bukan** rate limiter global karena instance Vercel dapat berbeda dan dapat berhenti kapan saja. Untuk website publik, aktifkan Vercel Firewall / WAF rate limiting pada `/api/search` agar pembatasan dilakukan di edge lintas instance.

Sebaiknya:
- Jangan mempublikasikan gender jika tidak diperlukan.
- Gunakan hanya data yang boleh diungkap ke publik.
- Gunakan ID yang tidak mudah ditebak jika memungkinkan.
- Pantau penggunaan dan biaya Blob serta Function.
- Jangan menampilkan URL CSV atau Blob pada frontend.
- Jangan menganggap `robots: noindex` sebagai kontrol keamanan.

## Struktur project

```text
pencarian-data-vercel/
├── app/
│   ├── api/
│   │   ├── cron/route.js
│   │   └── search/route.js
│   ├── globals.css
│   ├── layout.js
│   └── page.js
├── lib/
│   ├── blob-cache.js
│   └── csv.js
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── jsconfig.json
├── package.json
├── README.md
└── vercel.json
```
