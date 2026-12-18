-- Fase 1 (verifikasi akun): paket Mahasiswa/Dosen kini hanya untuk akun yang diverifikasi Admin.
-- Akun lama bertipe MAHASISWA belum pernah diverifikasi, jadi direset ke UMUM.
-- Korporat tidak diubah. Jalankan SEKALI per database (aman diulang).
BEGIN;
UPDATE "User" SET "segment" = 'UMUM' WHERE "segment" = 'MAHASISWA';
COMMIT;
