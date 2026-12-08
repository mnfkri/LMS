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
- **Database**: SQLite + Prisma ORM (`prisma/schema.prisma`)

## Menjalankan Secara Lokal

```bash
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

## Akun Demo (Sandi: `absolfin123`)

- **Peserta (Mahasiswa)**: `peserta@absolfin.id`
- **Instruktur**: `instruktur@absolfin.id`
- **Admin**: `admin@absolfin.id`
