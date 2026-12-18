# Absolfin Academy — LMS Pasar Modal Indonesia

Platform Learning Management System (LMS) berbasis web untuk pelatihan pasar modal Absolfin bagi **Umum**, **Mahasiswa**, dan **Korporat**.

## Fitur Utama

- **Katalog Kursus & Pendaftaran (Enrollment)**: Filter berdasarkan segmen peserta (`Umum`, `Mahasiswa`, `Korporat`), tingkat kesulitan (`Pemula`, `Menengah`, `Lanjutan`), dan pencarian topik.
- **Ruang Belajar & Progress Tracking**: Silabus terstruktur per modul, dukungan materi video, bacaan editorial, dan lampiran lembar kerja dengan pelacakan progres otomatis ke database.
- **Ujian Akhir, Penilaian Otomatis & Sertifikat**: Evaluasi pilihan ganda dengan penilaian instan, pembahasan setiap soal, serta penerbitan sertifikat digital bernomor seri unik (`ABS-YYYY-XXXX`) yang siap cetak/PDF.
- **Multi-Role & Autentikasi**: Mendukung peran **Peserta**, **Instruktur**, dan **Admin** berbasis sesi HTTP-only cookie + hashing `bcryptjs`.
- **Studio Kursus & Analitik Progres**: Instruktur dan Admin dapat menerbitkan kursus baru, memantau performa lintas segmen, serta mengekspor laporan progres peserta ke CSV.

## Tech Stack

- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: Vanilla CSS Design System (`src/app/globals.css`)
- **Database**: PostgreSQL (mis. Neon) + Prisma ORM (`prisma/schema.prisma`)

## Menjalankan Secara Lokal

```bash
cp .env.example .env        # isi DATABASE_URL (PostgreSQL) dan variabel lain
npm install
npx prisma db push          # buat/sinkronkan tabel
npx tsx prisma/seed.ts      # data contoh (HANYA untuk lokal/dev)
npm run dev
```

Variabel lingkungan dijelaskan di `.env.example`. Setelah `git pull` yang mengubah `prisma/schema.prisma`, jalankan ulang `npx prisma db push`.

## Upgrade database yang sudah berisi data

Kolom `role`, `segment`, `level`, `audience`, `status`, `paymentMethod`, dan `type` kini berupa enum PostgreSQL. Untuk database **yang sudah ada datanya**, jalankan skrip ini SEBELUM `npx prisma db push` (backup/branch dulu):

```bash
psql "$DATABASE_URL" -f prisma/sql/001_string_to_enums.sql
npx prisma db push
```

Skrip berhenti tanpa mengubah apa pun jika ada nilai di luar daftar yang diizinkan. Database baru/kosong tidak perlu skrip ini.

## Verifikasi harga Mahasiswa/Dosen (Fase 1)

Paket harga `mahasiswa` dan `dosen` kini ditegakkan di server: hanya akun dengan `verifiedType` aktif (belum lewat `verifiedUntil`) yang boleh memesannya, dan tampilan hanya menunjukkan paket yang boleh dibeli. Sebelum Fase 2 (unggah dokumen) rilis, Admin menandai akun lewat tab **Kelola pengguna → Verifikasi harga** (berlaku 12 bulan). Akun lama bertipe Mahasiswa direset ke Umum dengan:

```bash
psql "$DATABASE_URL" -f prisma/sql/002_reset_unverified_segments.sql   # setelah npx prisma db push
```

### Fase 2: unggah dokumen & antrean Admin

Pengguna mengunggah dokumen di **Profil → Verifikasi Mahasiswa/Dosen** (Mahasiswa: transkrip/KTM + KRS; Dosen: surat mengajar + NIDN/NIDK). Admin meninjau di tab **Verifikasi akun** (dokumen dibuka lewat endpoint terautentikasi, tidak pernah dibagikan di Drive); persetujuan berlaku 12 bulan, penolakan wajib beralasan, maksimal 3 penolakan. Dokumen dihapus 30 hari setelah keputusan oleh job harian `/api/cron/verification-retention` (`vercel.json`). Env yang dibutuhkan: `GOOGLE_VERIFICATION_FOLDER_ID` (folder privat, sebaiknya di **Shared Drive** karena service account tidak punya kuota penyimpanan sendiri) dan `CRON_SECRET`. Jalankan `npx prisma db push` (tabel baru, aman).

### Fase 3: statistik beranda

Angka kepercayaan di beranda (kelulusan, per-program, alumni, pengalaman, mitra, nama badan hukum) diedit Admin di **Dashboard → Statistik situs** (tabel `SiteSetting`, cache 5 menit, langsung diperbarui saat disimpan). Alumni = *alumni awal* (default 15.200) + sertifikat LMS yang terbit sejak *tanggal acuan*. Jalankan `npx prisma db push` (tabel baru).

### Fase 4: konten beranda

Testimoni (teks saja), FAQ, nama klien, dan jalur karier diedit Admin di **Dashboard → Konten beranda** (tabel `SiteSetting`, key `content`; nilai bawaan ada di `src/lib/site-content.ts`). Trainer diisi lewat tab **Trainer halaman muka** (seed tidak membuat trainer).

## Pengujian

```bash
npm test          # unit test fungsi inti (progres berurutan, embed, format harga, nomor sertifikat)
npm run lint
npx tsc --noEmit
```

## Keamanan singkat

- Login Google wajib `email_verified`; akun Super Admin diatur lewat `SUPER_ADMIN_EMAILS` dan hanya bisa masuk via Google.
- Mode demo (pembayaran simulasi) hanya aktif jika `NEXT_PUBLIC_DEMO_MODE=true` dan bukan produksi.
- Rate limit disimpan di tabel `RateLimit` (Postgres) sehingga berlaku lintas instance.
- Jangan jalankan `prisma/seed.ts` di produksi (membuat akun dengan sandi contoh).
