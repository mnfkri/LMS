import { PrismaClient, CourseLevel, Segment, LessonType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("absolfin123", 10);

  // 1. Users
  const admin = await prisma.user.upsert({
    where: { email: "admin@absolfin.id" },
    update: {},
    create: {
      name: "Dimas Mahendra",
      email: "admin@absolfin.id",
      passwordHash,
      role: "ADMIN",
      segment: "KORPORAT",
      organization: "PT Salasa Inovasi Investama (Absolfin)",
    },
  });

  const instructor = await prisma.user.upsert({
    where: { email: "instruktur@absolfin.id" },
    update: {},
    create: {
      name: "Raka Pratama, CFA, WMI",
      email: "instruktur@absolfin.id",
      passwordHash,
      role: "INSTRUCTOR",
      segment: "KORPORAT",
      organization: "Absolfin Faculty & Asesor LSP IKEPAMI",
    },
  });

  const studentMain = await prisma.user.upsert({
    where: { email: "peserta@absolfin.id" },
    update: {},
    create: {
      name: "Nadia Kusuma",
      email: "peserta@absolfin.id",
      passwordHash,
      role: "STUDENT",
      segment: "MAHASISWA",
      organization: "Universitas Indonesia (KSPM)",
    },
  });

  const studentCorp = await prisma.user.upsert({
    where: { email: "korporat@absolfin.id" },
    update: {},
    create: {
      name: "Budi Santoso",
      email: "korporat@absolfin.id",
      passwordHash,
      role: "STUDENT",
      segment: "KORPORAT",
      organization: "Dapen Mandiri / Bank BRI",
    },
  });

  const studentPublic = await prisma.user.upsert({
    where: { email: "umum@absolfin.id" },
    update: {},
    create: {
      name: "Siti Rahmawati",
      email: "umum@absolfin.id",
      passwordHash,
      role: "STUDENT",
      segment: "UMUM",
      organization: "Investor Ritel",
    },
  });

  // 2. Official Absolfin Courses (Synced with Project.zip — LSP IKEPAMI / BNSP & Masterclass)
  const coursesData = [
    {
      slug: "sertifikasi-wmi",
      code: "WMI",
      title: "Wakil Manajer Investasi (WMI)",
      subtitle: "Jenjang Kualifikasi 5 KKNI — Subbidang Pengelolaan Investasi (LSP IKEPAMI / BNSP & OJK).",
      description:
        "Program intensif persiapan uji kompetensi WMI mengacu pada SKKNI Kepmenaker RI No. 20 Tahun 2024 yang diujikan oleh LSP IKEPAMI (BNSP) dan diakui OJK. Mencakup 9 Unit Kompetensi Inti, bedah kisi-kisi asesmen, penyusunan Kertas Kerja Portofolio, serta akses LMS 12 bulan.",
      level: "LANJUTAN",
      audience: "KORPORAT",
      category: "Sertifikasi Profesi OJK",
      durationHours: 12,
      price: 2665000,
      pricingTiers: [
        { key: "mahasiswa", label: "Promo Mahasiswa (D3/S1 Min Sem-6)", price: 2665000, note: "Termasuk Live Zoom + LMS 12 Bln + Biaya Ujian LSP IKEPAMI" },
        { key: "dosen", label: "Promo Dosen Perguruan Tinggi", price: 2865000, note: "Khusus akademisi dengan NIDN/NIDK + Biaya Ujian LSP IKEPAMI" },
        { key: "pelatihanOnly", label: "Hanya Pelatihan (Tanpa Ujian)", price: 3300000, note: "Akses penuh kelas & LMS 12 Bln tanpa pendaftaran ujian" },
        { key: "reguler", label: "Reguler / Profesional & Korporat", price: 5964000, note: "Bundling lengkap + pendampingan Kertas Kerja 1-on-1 + Ujian BNSP" },
      ],
      thumbnail: "/images/course-portofolio.jpg",
      modules: [
        {
          order: 1,
          title: "Regulasi OJK, Produk Investasi & Prinsip Syariah",
          description: "Unit K.66BPM00.022.1 – 025.1: Perancangan, penerbitan, dan pendaftaran produk pengelolaan investasi.",
          lessons: [
            {
              order: 1,
              title: "Merancang & Mendaftarkan Produk Pengelolaan Investasi (KIK & OJK)",
              type: "VIDEO",
              durationMin: 25,
              minWatchSec: 10,
              videoUrl: "https://www.youtube.com/embed/p7HKvqRI_Bo",
              pptUrl: "https://docs.google.com/presentation/d/1E-6Y8Z-sample/embed",
              attachmentName: "Slide-WMI-Modul1-Produk-Investasi.pdf",
              content: `### Kerangka Hukum Pengelolaan Investasi di Indonesia
Pengelolaan portofolio kolektif (Reksa Dana) diatur berdasarkan **UU Pasar Modal No. 8 Tahun 1995** dan **UU P2SK No. 4 Tahun 2023** serta POJK terkait.

- **Kontrak Investasi Kolektif (KIK)**: Perjanjian antara Manajer Investasi dan Bank Kustodian yang mengikat pemegang Unit Penyertaan.
- **Peran Bank Kustodian**: Menyimpan aset secara terpisah dari kekayaan Manajer Investasi, menghitung NAB/UP harian, dan melakukan settlement.
- **Pernyataan Pendaftaran OJK**: Prospektus wajib memuat kebijakan investasi, alokasi aset, risiko utama, serta rincian biaya secara transparan.

> **Poin Asesmen SKKNI 2024**: Manajer Investasi dilarang menjanjikan imbal hasil pasti (guaranteed return) pada Reksa Dana konvensional maupun syariah.`,
            },
            {
              order: 2,
              title: "Produk Pengelolaan Investasi Syariah & Daftar Efek Syariah (DES)",
              type: "PPT",
              durationMin: 20,
              minWatchSec: 10,
              pptUrl: "https://docs.google.com/presentation/d/1E-6Y8Z-sample/embed",
              attachmentName: "Slide-WMI-Modul1-Pasar-Modal-Syariah.pdf",
              content: `### Kriteria Efek Syariah (POJK 35/POJK.04/2017 & Fatwa DSN-MUI)
Agar suatu saham masuk ke dalam **Daftar Efek Syariah (DES)** yang diterbitkan OJK secara berkala:

1. **Screening Kegiatan Usaha**: Tidak bertentangan dengan prinsip syariah (bebas perjudian, riba berbasis bunga, produk haram).
2. **Screening Rasio Keuangan**:
   - Total utang berbasis bunga dibandingkan total aset **tidak lebih dari 45%**.
   - Total pendapatan bunga & pendapatan non-halal dibandingkan total pendapatan usaha **tidak lebih dari 10%**.
3. **Cleansing (Pembersihan Dana Non-Halal)**: Dilakukan sesuai pedoman Dewan Pengawas Syariah (DPS) untuk dana sosial.`,
            },
          ],
          moduleQuiz: {
            title: "Mini-Quiz Modul 1: Regulasi & Produk Pengelolaan Investasi",
            passingScore: 70,
            questions: [
              {
                order: 1,
                prompt: "Pihak yang bertugas menyimpan aset Reksa Dana secara terpisah dari kekayaan Manajer Investasi dan menghitung NAB harian adalah...",
                options: ["Perusahaan Efek", "Bank Kustodian", "Biro Administrasi Efek", "Wali Amanat"],
                correctIndex: 1,
                explanation: "Bank Kustodian bertanggung jawab atas penyimpanan kolektif aset Reksa Dana serta perhitungan NAB/Unit Penyertaan setiap hari bursa.",
              },
              {
                order: 2,
                prompt: "Berdasarkan kriteria Daftar Efek Syariah (DES) OJK, batas maksimal rasio utang berbasis bunga terhadap total aset adalah...",
                options: ["25%", "35%", "45%", "60%"],
                correctIndex: 2,
                explanation: "POJK 35/2017 menetapkan batas maksimal total utang berbasis bunga terhadap total aset sebesar 45%.",
              },
            ],
          },
        },
        {
          order: 2,
          title: "Strategi Portofolio, IPS & Evaluasi Kinerja (Kertas Kerja WMI)",
          description: "Unit K.66BPM00.026.1 – 036.1: Penyusunan IPS, seleksi efek, dan evaluasi Sharpe/Treynor/Jensen.",
          lessons: [
            {
              order: 1,
              title: "Penyusunan Investment Policy Statement (IPS) & Alokasi Aset",
              type: "VIDEO",
              durationMin: 28,
              minWatchSec: 10,
              videoUrl: "https://www.youtube.com/embed/p7HKvqRI_Bo",
              attachmentName: "Template-Kertas-Kerja-IPS-WMI.pdf",
              content: `### Struktur Kertas Kerja Portofolio (IPS)
Dalam uji wawancara asesor LSP IKEPAMI, peserta WMI harus mampu menyusun IPS yang konsisten antara profil nasabah dan alokasi aset:

- **Return Objective**: Target imbal hasil riil di atas inflasi atau benchmark (IHSG / INDOBeX).
- **Risk Tolerance**: Menggabungkan *Ability to take risk* (horizon waktu, likuiditas) dan *Willingness to take risk*.
- **Strategic Asset Allocation (SAA)**: Penentuan bobot jangka panjang pada Ekuitas, Obligasi, dan Pasar Uang.
- **Tactical Asset Allocation (TAA)**: Penyesuaian jangka pendek memanfaatkan siklus suku bunga BI-Rate dan makroekonomi.`,
            },
            {
              order: 2,
              title: "Evaluasi Kinerja Portofolio: Sharpe Ratio, Treynor & Jensen Alpha",
              type: "PPT",
              durationMin: 22,
              minWatchSec: 10,
              attachmentName: "Slide-WMI-Evaluasi-Kinerja-Portofolio.pdf",
              content: `### Rumus Risk-Adjusted Return Wajib Hafal
| Metrik | Rumus | Risiko yang Digunakan |
| :--- | :--- | :--- |
| **Sharpe Ratio** | (Rp − Rf) / σp | Total Risiko (Standar Deviasi) |
| **Treynor Ratio** | (Rp − Rf) / βp | Risiko Sistematis (Beta) |
| **Jensen's Alpha (α)** | Rp − [Rf + βp(Rm − Rf)] | Kelebihan return di atas ekspektasi CAPM |

> **Tips Ujian**: Gunakan **Sharpe Ratio** untuk portofolio yang belum terdiversifikasi penuh, dan **Treynor Ratio** untuk portofolio yang sudah terdiversifikasi baik.`,
            },
          ],
          moduleQuiz: {
            title: "Mini-Quiz Modul 2: IPS & Evaluasi Kinerja Portofolio",
            passingScore: 70,
            questions: [
              {
                order: 1,
                prompt: "Metrik evaluasi portofolio yang membagi excess return dengan risiko sistematis (Beta) adalah...",
                options: ["Sharpe Ratio", "Treynor Ratio", "Standard Deviation", "Current Ratio"],
                correctIndex: 1,
                explanation: "Treynor Ratio = (Rp - Rf) / Beta, mengukur kompensasi imbal hasil per unit risiko sistematis.",
              },
              {
                order: 2,
                prompt: "Jika Jensen's Alpha bernilai positif (+2.5%), artinya...",
                options: [
                  "Portofolio menghasilkan return lebih tinggi dari prediksi CAPM sesuai risikonya",
                  "Portofolio mengalami kerugian sebesar 2.5%",
                  "Beta portofolio lebih kecil dari nol",
                  "Biaya manajemen melebihi imbal hasil",
                ],
                correctIndex: 0,
                explanation: "Alpha positif menandakan manajer investasi berhasil memberikan nilai tambah (outperformance) di atas benchmark risk-adjusted.",
              },
            ],
          },
        },
      ],
      quiz: {
        title: "Ujian Akhir CBT: Sertifikasi Wakil Manajer Investasi (WMI)",
        passingScore: 75,
        timeLimitMin: 20,
        questions: [
          {
            order: 1,
            prompt: "Dokumen legal utama yang mengikat Manajer Investasi dan Bank Kustodian dalam pengelolaan Reksa Dana berbentuk KIK adalah...",
            options: ["Prospektus Ringkas", "Kontrak Investasi Kolektif (KIK)", "Perjanjian Emisi", "Order Book"],
            correctIndex: 1,
            explanation: "KIK adalah kontrak legal antara Manajer Investasi dan Bank Kustodian yang mengikat pemegang Unit Penyertaan.",
          },
          {
            order: 2,
            prompt: "Batas maksimal rasio pendapatan non-halal terhadap total pendapatan usaha untuk kriteria Daftar Efek Syariah (DES) adalah...",
            options: ["5%", "10%", "25%", "45%"],
            correctIndex: 1,
            explanation: "Total pendapatan bunga dan pendapatan tidak halal lainnya maksimal 10% dari total pendapatan usaha.",
          },
          {
            order: 3,
            prompt: "Komponen IPS yang menentukan bobot jangka panjang kelas aset berdasarkan tujuan & profil risiko nasabah adalah...",
            options: ["Strategic Asset Allocation (SAA)", "Day Trading", "Margin Call", "Short Selling"],
            correctIndex: 0,
            explanation: "SAA menetapkan bobot dasar jangka panjang (mis. 60% Obligasi, 30% Saham, 10% Pasar Uang) sesuai profil risiko.",
          },
          {
            order: 4,
            prompt: "Jika Return Portofolio = 14%, Risk-Free Rate = 6%, dan Standar Deviasi = 8%, berapakah Sharpe Ratio-nya?",
            options: ["0.50", "0.75", "1.00", "1.75"],
            correctIndex: 2,
            explanation: "Sharpe Ratio = (14% - 6%) / 8% = 8% / 8% = 1.00.",
          },
        ],
      },
    },
    {
      slug: "sertifikasi-wppe",
      code: "WPPE",
      title: "Wakil Perantara Pedagang Efek (WPPE)",
      subtitle: "Jenjang Kualifikasi 5 KKNI — Subbidang Perantara Pedagang Efek Penuh (LSP IKEPAMI / BNSP).",
      description:
        "Program persiapan sertifikasi WPPE Penuh sesuai SKKNI No. 20 Tahun 2024 bagi calon pialang saham, institutional sales, dan profesional perbankan/sekuritas. Membahas mekanisme transaksi BEI, pembukaan rekening efek, manajemen risiko broker, dan kepatuhan OJK.",
      level: "MENENGAH",
      audience: "MAHASISWA",
      category: "Sertifikasi Profesi OJK",
      durationHours: 15,
      price: 2416000,
      pricingTiers: [
        { key: "mahasiswa", label: "Promo Mahasiswa (D3/S1 Min Sem-6)", price: 2416000, note: "Live Zoom 15 Jam++ + LMS 12 Bln + Biaya Ujian LSP IKEPAMI" },
        { key: "dosen", label: "Promo Dosen Perguruan Tinggi", price: 2665000, note: "Khusus dosen aktif (NIDN/NIDK) + Ujian BNSP" },
        { key: "pelatihanOnly", label: "Hanya Pelatihan (Tanpa Ujian)", price: 3000000, note: "Akses kelas & bank soal SKKNI 2024 tanpa pendaftaran ujian" },
        { key: "reguler", label: "Reguler / Profesional & Korporat", price: 5664000, note: "Paket lengkap + garansi Free Retake + dukungan invoice HRD" },
      ],
      thumbnail: "/images/course-pasar-modal.jpg",
      modules: [
        {
          order: 1,
          title: "Mekanisme Perdagangan BEI & Pembukaan Rekening Efek",
          description: "Struktur SRO (BEI, KPEI, KSEI), KYC/CDD nasabah, RDN, dan aturan fraksi harga.",
          lessons: [
            {
              order: 1,
              title: "Ekosistem SRO, Prinsip KYC/APU-PPT & Pembukaan RDN",
              type: "VIDEO",
              durationMin: 22,
              minWatchSec: 10,
              videoUrl: "https://www.youtube.com/embed/p7HKvqRI_Bo",
              attachmentName: "Slide-WPPE-Ekosistem-BEI-KYC.pdf",
              content: `### Peran WPPE dan Struktur SRO Indonesia
- **BEI**: Menyelenggarakan sistem perdagangan efek (JATS) secara teratur, wajar, dan efisien.
- **KPEI**: Menjamin penyelesaian transaksi bursa (Novasi & Kliring).
- **KSEI**: Menyimpan efek secara elektronik dan menerbitkan **SID** serta **SRE**.
- **KYC & APU-PPT**: WPPE wajib melakukan identifikasi, verifikasi profil risiko, dan sumber dana calon nasabah sebelum membuka Rekening Efek & RDN.`,
            },
            {
              order: 2,
              title: "Order Book, Fraksi Harga, Auto Rejection & Settlement T+2",
              type: "PPT",
              durationMin: 20,
              minWatchSec: 10,
              attachmentName: "Panduan-Mekanisme-Perdagangan-BEI.pdf",
              content: `### Aturan Transaksi Pasar Reguler BEI
1. **1 Lot = 100 lembar saham**.
2. **Prioritas Pencocokan Order**: *Price Priority* (harga beli tertinggi / jual terendah didahulukan), lalu *Time Priority*.
3. **Fraksi Harga**:
   - < Rp200: Rp1 | Rp200–<Rp500: Rp2 | Rp500–<Rp2.000: Rp5 | Rp2.000–<Rp5.000: Rp10 | >= Rp5.000: Rp25.
4. **Settlement**: Penyelesaian dana & efek berlaku **T+2**.`,
            },
          ],
          moduleQuiz: {
            title: "Mini-Quiz Modul 1: Mekanisme BEI & KYC",
            passingScore: 70,
            questions: [
              {
                order: 1,
                prompt: "Urutan prioritas pencocokan pesanan (matching order) pada sistem JATS di BEI adalah...",
                options: ["Volume lalu Waktu", "Harga (Price) lalu Waktu (Time)", "Waktu lalu Broker", "Acak sesuai antrean"],
                correctIndex: 1,
                explanation: "JATS BEI menerapkan Price Priority terlebih dahulu, kemudian Time Priority untuk harga yang sama.",
              },
              {
                order: 2,
                prompt: "Berapa fraksi harga saham pada rentang Rp2.000 sampai di bawah Rp5.000?",
                options: ["Rp2", "Rp5", "Rp10", "Rp25"],
                correctIndex: 2,
                explanation: "Rentang Rp2.000 hingga < Rp5.000 menggunakan tick size Rp10.",
              },
            ],
          },
        },
        {
          order: 2,
          title: "Etika Profesi WPPE, Pemasaran Efek & Manajemen Risiko",
          description: "Larangan front running, insider trading, kesesuaian produk (suitability), dan manajemen margin.",
          lessons: [
            {
              order: 1,
              title: "Kode Etik WPPE & Pencegahan Pelanggaran Pasar Modal",
              type: "VIDEO",
              durationMin: 18,
              minWatchSec: 10,
              videoUrl: "https://www.youtube.com/embed/p7HKvqRI_Bo",
              attachmentName: "Slide-WPPE-Etika-Profesi.pdf",
              content: `### Larangan Mutlak Bagi Pemegang Lisensi WPPE
- **Front Running**: Mendahulukan transaksi pribadi sebelum mengeksekusi order besar nasabah.
- **Churning**: Melakukan transaksi berlebihan pada rekening nasabah semata demi komisi.
- **Insider Trading**: Memanfaatkan informasi material non-publik untuk bertransaksi efek.
- **Suitability Principle**: Rekomendasi efek wajib selaras dengan profil risiko dan tujuan finansial nasabah.`,
            },
            {
              order: 2,
              title: "Manajemen Risiko Transaksi Margin & Forced Sell",
              type: "ARTICLE",
              durationMin: 16,
              minWatchSec: 10,
              content: `### Pengendalian Risiko Pembiayaan Margin
Fasilitas margin hanya boleh diberikan untuk efek yang masuk daftar **Efek Margin BEI**.
- **Initial Margin**: Jaminan awal minimal sesuai ketentuan OJK & perusahaan efek.
- **Margin Call**: Peringatan ketika rasio pembiayaan melewati ambang batas (mis. > 65%) akibat penurunan harga saham jaminan.
- **Forced Sell**: Penjualan paksa oleh sekuritas apabila nasabah tidak menambah jaminan hingga batas waktu (mis. rasio >= 80%).`,
            },
          ],
          moduleQuiz: {
            title: "Mini-Quiz Modul 2: Etika & Manajemen Risiko WPPE",
            passingScore: 70,
            questions: [
              {
                order: 1,
                prompt: "Praktik pialang yang melakukan transaksi beli/jual berlebihan di rekening nasabah demi mendapatkan komisi disebut...",
                options: ["Arbitrase", "Churning", "Hedging", "Rebalancing"],
                correctIndex: 1,
                explanation: "Churning adalah pelanggaran etika berat berupa transaksi berlebihan yang tidak menguntungkan nasabah.",
              },
              {
                order: 2,
                prompt: "Mendahulukan transaksi rekening pribadi sebelum menjalankan instruksi order besar milik nasabah disebut...",
                options: ["Front Running", "Dollar Cost Averaging", "Short Covering", "Book Building"],
                correctIndex: 0,
                explanation: "Front running melanggar kewajiban mengutamakan kepentingan nasabah di atas kepentingan pribadi.",
              },
            ],
          },
        },
      ],
      quiz: {
        title: "Ujian Akhir CBT: Sertifikasi WPPE Penuh",
        passingScore: 75,
        timeLimitMin: 20,
        questions: [
          {
            order: 1,
            prompt: "Lembaga SRO yang menjamin penyelesaian transaksi efek di Bursa Efek Indonesia adalah...",
            options: ["KPEI", "KSEI", "OJK", "LPS"],
            correctIndex: 0,
            explanation: "KPEI (Kliring Penjaminan Efek Indonesia) berperan sebagai Central Counterparty yang menjamin penyelesaian transaksi.",
          },
          {
            order: 2,
            prompt: "Siklus penyelesaian transaksi (settlement) saham di pasar reguler BEI adalah...",
            options: ["T+0", "T+1", "T+2", "T+3"],
            correctIndex: 2,
            explanation: "Settlement pasar reguler BEI berlangsung pada T+2.",
          },
          {
            order: 3,
            prompt: "Prinsip memastikan produk efek yang direkomendasikan sesuai dengan profil risiko nasabah disebut...",
            options: ["Churning", "Suitability", "Speculation", "Window Dressing"],
            correctIndex: 1,
            explanation: "Suitability memastikan setiap rekomendasi investasi sesuai kemampuan dan profil risiko nasabah.",
          },
          {
            order: 4,
            prompt: "Satuan perdagangan 1 Lot saham di BEI setara dengan...",
            options: ["10 lembar", "50 lembar", "100 lembar", "1.000 lembar"],
            correctIndex: 2,
            explanation: "1 Lot di Bursa Efek Indonesia sama dengan 100 lembar saham.",
          },
        ],
      },
    },
    {
      slug: "sertifikasi-waperd",
      code: "WAPERD",
      title: "Wakil Agen Penjual Efek Reksadana (WAPERD)",
      subtitle: "Jenjang Kualifikasi 4 KKNI — Pemasaran & Penjualan Efek Reksa Dana untuk Perbankan, Fintech & Umum.",
      description:
        "Program sertifikasi WAPERD bagi Relationship Manager perbankan, agen penjual fintech, mahasiswa, dan masyarakat umum. Mempelajari jenis-jenis Reksa Dana, perhitungan NAB/UP, profil risiko nasabah, serta ketentuan pemasaran OJK.",
      level: "PEMULA",
      audience: "UMUM",
      category: "Sertifikasi Profesi OJK",
      durationHours: 10,
      price: 2850000,
      pricingTiers: [
        { key: "mahasiswa", label: "Promo Mahasiswa", price: 2050000, note: "Tarif khusus mahasiswa aktif + LMS 12 Bln + Ujian LSP" },
        { key: "pelatihanOnly", label: "Hanya Pelatihan (Tanpa Ujian)", price: 1500000, note: "Materi lengkap WAPERD & bank soal tanpa pendaftaran ujian" },
        { key: "reguler", label: "Reguler / Perbankan & Umum", price: 2850000, note: "Bundling pelatihan + Ujian Resmi LSP + E-Sertifikat" },
      ],
      thumbnail: "/images/course-pasar-modal.jpg",
      modules: [
        {
          order: 1,
          title: "Konsep Dasar Reksa Dana & Perhitungan NAB/Unit Penyertaan",
          description: "Mengenal 4 jenis utama Reksa Dana, mekanisme subscription/redemption, dan kalkulasi NAB.",
          lessons: [
            {
              order: 1,
              title: "4 Jenis Reksa Dana & Karakteristik Risiko-Imbal Hasil",
              type: "VIDEO",
              durationMin: 18,
              minWatchSec: 10,
              videoUrl: "https://www.youtube.com/embed/p7HKvqRI_Bo",
              attachmentName: "Slide-WAPERD-Jenis-Reksa-Dana.pdf",
              content: `### Klasifikasi Reksa Dana Konvensional & Syariah
- **Reksa Dana Pasar Uang (RDPU)**: 100% instrumen pasar uang / obligasi jatuh tempo < 1 tahun. Risiko paling rendah.
- **Reksa Dana Pendapatan Tetap (RDPT)**: Minimal 80% pada efek bersifat utang (obligasi/sukuk).
- **Reksa Dana Campuran (RDC)**: Kombinasi saham, obligasi, dan pasar uang (maksimal 79% per kelas aset).
- **Reksa Dana Saham (RDS)**: Minimal 80% pada efek bersifat ekuitas. Potensi return & volatilitas tertinggi.`,
            },
            {
              order: 2,
              title: "Menghitung NAB/UP, Cut-Off Time & Biaya Transaksi",
              type: "PPT",
              durationMin: 16,
              minWatchSec: 10,
              attachmentName: "Latihan-Perhitungan-NAB-WAPERD.pdf",
              content: `### Rumus Nilai Aktiva Bersih per Unit Penyertaan (NAB/UP)
- **NAB** = Total Nilai Pasar Aset Portofolio − Total Kewajiban (biaya MI, Bank Kustodian, dll).
- **NAB/UP** = Total NAB / Jumlah Unit Penyertaan Beredar.
- **Cut-Off Time**: Transaksi *subscription* atau *redemption* yang diterima lengkap sebelum pukul **13.00 WIB** diproses menggunakan NAB akhir hari bursa tersebut.`,
            },
          ],
          moduleQuiz: {
            title: "Mini-Quiz Modul 1: Jenis Reksa Dana & NAB",
            passingScore: 70,
            questions: [
              {
                order: 1,
                prompt: "Reksa Dana yang wajib menempatkan minimal 80% portofolionya pada efek bersifat ekuitas adalah...",
                options: ["Reksa Dana Pasar Uang", "Reksa Dana Pendapatan Tetap", "Reksa Dana Saham", "Reksa Dana Terproteksi"],
                correctIndex: 2,
                explanation: "Reksa Dana Saham menempatkan minimal 80% asetnya pada instrumen saham.",
              },
              {
                order: 2,
                prompt: "Batas waktu (cut-off time) standar transaksi Reksa Dana agar diproses menggunakan NAB hari bursa yang sama adalah...",
                options: ["10.00 WIB", "13.00 WIB", "15.00 WIB", "17.00 WIB"],
                correctIndex: 1,
                explanation: "Transaksi lengkap sebelum pukul 13.00 WIB diproses dengan NAB penutupan hari bursa tersebut.",
              },
            ],
          },
        },
      ],
      quiz: {
        title: "Ujian Akhir CBT: Sertifikasi WAPERD",
        passingScore: 75,
        timeLimitMin: 15,
        questions: [
          {
            order: 1,
            prompt: "Jika investor membeli Reksa Dana Rp10.000.000 pada NAB/UP Rp2.000 (tanpa biaya beli), berapa unit penyertaan yang diperoleh?",
            options: ["2.000 unit", "5.000 unit", "10.000 unit", "20.000 unit"],
            correctIndex: 1,
            explanation: "Jumlah Unit = Rp10.000.000 / Rp2.000 = 5.000 unit penyertaan.",
          },
          {
            order: 2,
            prompt: "Reksa Dana dengan tingkat risiko paling rendah dan cocok untuk dana darurat adalah...",
            options: ["Reksa Dana Saham", "Reksa Dana Campuran", "Reksa Dana Pasar Uang", "Reksa Dana Indeks Saham"],
            correctIndex: 2,
            explanation: "RDPU berinvestasi 100% pada instrumen pasar uang dan surat utang jatuh tempo < 1 tahun.",
          },
          {
            order: 3,
            prompt: "Imbal hasil Reksa Dana termasuk objek pajak penghasilan bagi investor ritel di Indonesia?",
            options: ["Ya, pajak final 10%", "Tidak, bukan merupakan objek pajak", "Ya, pajak progresif 15%", "Ya, PPN 11%"],
            correctIndex: 1,
            explanation: "Sesuai UU PPh, bagian laba yang diterima pemegang unit penyertaan Reksa Dana bukan merupakan objek pajak.",
          },
        ],
      },
    },
    {
      slug: "masterclass-analisis-fundamental-saham",
      code: "STOCK-PRO",
      title: "Masterclass: Analisis Fundamental & Valuasi Saham",
      subtitle: "Bedah laporan keuangan tahunan, rasio kunci (PER, PBV, ROE), DCF, dan Margin of Safety untuk emiten BEI.",
      description:
        "Program masterclass praktis bagi investor umum, mahasiswa, dan analis junior untuk menilai kualitas bisnis emiten secara objektif menggunakan 3 laporan keuangan utama serta menyusun estimasi nilai wajar saham.",
      level: "MENENGAH",
      audience: "UMUM",
      category: "Masterclass Investasi",
      durationHours: 8,
      price: 1499000,
      pricingTiers: [
        { key: "mahasiswa", label: "Tarif Mahasiswa / KSPM", price: 499000, note: "Akses penuh video, template valuasi Excel & E-Sertifikat" },
        { key: "reguler", label: "Reguler / Umum", price: 1499000, note: "Akses 12 bulan + studi kasus emiten LQ45 + E-Sertifikat" },
      ],
      thumbnail: "/images/course-fundamental.jpg",
      modules: [
        {
          order: 1,
          title: "Bedah 3 Laporan Keuangan & Kualitas Laba Emiten",
          description: "Membaca Laba Rugi, Neraca, dan Laporan Arus Kas untuk mendeteksi emiten sehat.",
          lessons: [
            {
              order: 1,
              title: "Anatomi Laba Rugi, Neraca & Free Cash Flow (FCF)",
              type: "VIDEO",
              durationMin: 24,
              minWatchSec: 10,
              videoUrl: "https://www.youtube.com/embed/p7HKvqRI_Bo",
              attachmentName: "Template-Bedah-LK-Emiten-Absolfin.xlsx",
              content: `### Cash is Fact, Profit is Opinion
- **Operating Cash Flow (OCF)** harus konsisten positif dan mendukung laba bersih akuntansi.
- **Free Cash Flow (FCF)** = OCF − Capital Expenditure (CapEx).
- **Debt to Equity Ratio (DER)**: Ukur kesehatan struktur permodalan dibandingkan rata-rata industri.`,
            },
            {
              order: 2,
              title: "Valuasi Relatif (PER, PBV, ROE) & Margin of Safety",
              type: "PPT",
              durationMin: 20,
              minWatchSec: 10,
              attachmentName: "Slide-Valuasi-Emiten-LQ45.pdf",
              content: `### Kerangka Valuasi Saham BEI
- **ROE > 15%**: Menunjukkan efisiensi tinggi manajemen menghasilkan laba dari ekuitas.
- **PBV + ROE**: Kombinasi utama untuk menilai emiten sektor perbankan.
- **Margin of Safety (MoS)** = (Nilai Intrinsik − Harga Pasar) / Nilai Intrinsik.`,
            },
          ],
          moduleQuiz: {
            title: "Mini-Quiz Modul 1: Laporan Keuangan & Valuasi",
            passingScore: 70,
            questions: [
              {
                order: 1,
                prompt: "Free Cash Flow (FCF) dihitung dengan rumus...",
                options: [
                  "Laba Bersih + Dividen",
                  "Operating Cash Flow dikurangi Capital Expenditure (CapEx)",
                  "Total Aset dikurangi Ekuitas",
                  "Pendapatan dikurangi Beban Usaha",
                ],
                correctIndex: 1,
                explanation: "FCF adalah kas bebas setelah perusahaan membiayai belanja modal (CapEx) dari arus kas operasinya.",
              },
              {
                order: 2,
                prompt: "Jika nilai intrinsik saham Rp4.000 dan harga pasar Rp3.000, berapakah Margin of Safety-nya?",
                options: ["15%", "20%", "25%", "33%"],
                correctIndex: 2,
                explanation: "MoS = (4.000 - 3.000) / 4.000 = 25%.",
              },
            ],
          },
        },
      ],
      quiz: {
        title: "Ujian Akhir: Analisis Fundamental & Valuasi Saham",
        passingScore: 75,
        timeLimitMin: 15,
        questions: [
          {
            order: 1,
            prompt: "Rasio valuasi utama yang lazim dipakai untuk sektor perbankan adalah...",
            options: ["PBV & ROE", "Inventory Turnover", "Price to Sales", "EV/EBITDA"],
            correctIndex: 0,
            explanation: "PBV dan ROE paling relevan karena aset bank berbentuk instrumen keuangan bernilai wajar.",
          },
          {
            order: 2,
            prompt: "Mengapa Operating Cash Flow (OCF) wajib diperiksa selain Laba Bersih?",
            options: [
              "Memastikan laba akuntansi benar-benar terealisasi menjadi arus kas masuk",
              "Menentukan jumlah lot saham beredar",
              "Mengatur jam buka bursa",
              "Menghitung pajak dividen",
            ],
            correctIndex: 0,
            explanation: "OCF memverifikasi kualitas kas dari laba berbasis akrual.",
          },
          {
            order: 3,
            prompt: "Semakin tinggi ketidakpastian bisnis suatu emiten, maka Margin of Safety yang dibutuhkan investor seharusnya...",
            options: ["Semakin kecil", "Semakin besar", "Nol persen", "Negatif"],
            correctIndex: 1,
            explanation: "Ketidakpastian tinggi menuntut bantalan diskon (Margin of Safety) yang lebih besar.",
          },
        ],
      },
    },
  ];

  const createdCourses: Array<{
    id: string;
    slug: string;
    lessonIds: string[];
    moduleQuizIds: string[];
    quizId: string;
  }> = [];

  for (const c of coursesData) {
    const existing = await prisma.course.findUnique({
      where: { slug: c.slug },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: { lessons: { orderBy: { order: "asc" } }, moduleQuiz: true },
        },
        quiz: true,
      },
    });

    if (existing) {
      await prisma.course.update({
        where: { id: existing.id },
        data: {
          code: c.code,
          price: c.price,
          pricingTiersJson: JSON.stringify(c.pricingTiers),
        },
      });
      createdCourses.push({
        id: existing.id,
        slug: existing.slug,
        lessonIds: existing.modules.flatMap((m) => m.lessons.map((l) => l.id)),
        moduleQuizIds: existing.modules.map((m) => m.moduleQuiz?.id).filter(Boolean) as string[],
        quizId: existing.quiz?.id ?? "",
      });
      continue;
    }

    const course = await prisma.course.create({
      data: {
        slug: c.slug,
        code: c.code,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        level: c.level as CourseLevel,
        audience: c.audience as Segment,
        category: c.category,
        durationHours: c.durationHours,
        price: c.price,
        pricingTiersJson: JSON.stringify(c.pricingTiers),
        accessDays: 365,
        thumbnail: c.thumbnail,
        published: true,
        instructorId: instructor.id,
        modules: {
          create: c.modules.map((m) => ({
            order: m.order,
            title: m.title,
            description: m.description,
            lessons: {
              create: m.lessons.map((l) => ({
                order: l.order,
                title: l.title,
                type: l.type as LessonType,
                durationMin: l.durationMin,
                minWatchSec: l.minWatchSec,
                content: l.content,
                videoUrl: "videoUrl" in l ? l.videoUrl : null,
                pptUrl: "pptUrl" in l ? l.pptUrl : null,
                attachmentName: "attachmentName" in l ? l.attachmentName : null,
              })),
            },
            moduleQuiz: m.moduleQuiz
              ? {
                  create: {
                    title: m.moduleQuiz.title,
                    passingScore: m.moduleQuiz.passingScore,
                    questions: {
                      create: m.moduleQuiz.questions.map((q) => ({
                        order: q.order,
                        prompt: q.prompt,
                        optionsJson: JSON.stringify(q.options),
                        correctIndex: q.correctIndex,
                        explanation: q.explanation,
                      })),
                    },
                  },
                }
              : undefined,
          })),
        },
        quiz: {
          create: {
            title: c.quiz.title,
            passingScore: c.quiz.passingScore,
            timeLimitMin: c.quiz.timeLimitMin,
            questions: {
              create: c.quiz.questions.map((q) => ({
                order: q.order,
                prompt: q.prompt,
                optionsJson: JSON.stringify(q.options),
                correctIndex: q.correctIndex,
                explanation: q.explanation,
              })),
            },
          },
        },
      },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: { lessons: { orderBy: { order: "asc" } }, moduleQuiz: true },
        },
        quiz: true,
      },
    });

    createdCourses.push({
      id: course.id,
      slug: course.slug,
      lessonIds: course.modules.flatMap((m) => m.lessons.map((l) => l.id)),
      moduleQuizIds: course.modules.map((m) => m.moduleQuiz?.id).filter(Boolean) as string[],
      quizId: course.quiz?.id ?? "",
    });
  }

  // 3. Seed Corporate & Campus Vouchers
  const vouchersData = [
    {
      code: "KSPM-UI-100",
      description: "Voucher Akses 100% Gratis — Galeri Investasi & KSPM Mahasiswa",
      discountPercent: 100,
      maxUses: 100,
    },
    {
      code: "KORPORAT-100",
      description: "Voucher In-House Training B2B (Bank BRI, Dapen Mandiri & Mitra Korporat)",
      discountPercent: 100,
      maxUses: 50,
    },
    {
      code: "ABSOLFIN-20",
      description: "Promo Diskon 20% Semua Program Sertifikasi & Masterclass",
      discountPercent: 20,
      maxUses: 200,
    },
  ];

  for (const v of vouchersData) {
    await prisma.voucher.upsert({
      where: { code: v.code },
      update: {},
      create: v,
    });
  }

  // 4. Seed realistic Paid Orders, Pending Order (for Admin confirmation demo), Enrollments & Certificates
  const wmi = createdCourses.find((c) => c.slug === "sertifikasi-wmi");
  const wppe = createdCourses.find((c) => c.slug === "sertifikasi-wppe");
  const stockPro = createdCourses.find((c) => c.slug === "masterclass-analisis-fundamental-saham");

  // Nadia bought WPPE (partially completed: Lesson 1 done, Lesson 2 unlocked, Modul 2 locked!)
  if (wppe) {
    await prisma.order.upsert({
      where: { invoiceNo: "INV-2026-0001" },
      update: {},
      create: {
        invoiceNo: "INV-2026-0001",
        userId: studentMain.id,
        courseId: wppe.id,
        tierLabel: "Promo Mahasiswa (D3/S1 Min Sem-6)",
        baseAmount: 2416000,
        discountAmount: 2416000,
        finalAmount: 0,
        voucherCode: "KSPM-UI-100",
        status: "PAID",
        paymentMethod: "VOUCHER_100",
        paidAt: new Date("2026-12-03T09:00:00Z"),
      },
    });
    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: studentMain.id, courseId: wppe.id } },
      update: {},
      create: {
        userId: studentMain.id,
        courseId: wppe.id,
        progressPct: 17,
      },
    });
    if (wppe.lessonIds[0]) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: studentMain.id, lessonId: wppe.lessonIds[0] } },
        update: {},
        create: {
          userId: studentMain.id,
          lessonId: wppe.lessonIds[0],
          completed: true,
          completedAt: new Date("2026-12-04T10:00:00Z"),
        },
      });
    }
  }

  // Budi (Korporat) completed WMI with certificate
  if (wmi) {
    await prisma.order.upsert({
      where: { invoiceNo: "INV-2026-0002" },
      update: {},
      create: {
        invoiceNo: "INV-2026-0002",
        userId: studentCorp.id,
        courseId: wmi.id,
        tierLabel: "Reguler / Profesional & Korporat",
        baseAmount: 5964000,
        discountAmount: 5964000,
        finalAmount: 0,
        voucherCode: "KORPORAT-100",
        status: "PAID",
        paymentMethod: "VOUCHER_100",
        paidAt: new Date("2026-12-01T08:00:00Z"),
      },
    });
    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: studentCorp.id, courseId: wmi.id } },
      update: {},
      create: {
        userId: studentCorp.id,
        courseId: wmi.id,
        progressPct: 100,
        completedAt: new Date("2026-12-05T15:00:00Z"),
      },
    });
    for (const lid of wmi.lessonIds) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: studentCorp.id, lessonId: lid } },
        update: {},
        create: { userId: studentCorp.id, lessonId: lid, completed: true, completedAt: new Date("2026-12-05T14:00:00Z") },
      });
    }
    for (const mqId of wmi.moduleQuizIds) {
      const exists = await prisma.moduleQuizAttempt.findFirst({ where: { userId: studentCorp.id, moduleQuizId: mqId } });
      if (!exists) {
        await prisma.moduleQuizAttempt.create({
          data: { userId: studentCorp.id, moduleQuizId: mqId, score: 100, passed: true, answersJson: "[1,2]" },
        });
      }
    }
    await prisma.certificate.upsert({
      where: { userId_courseId: { userId: studentCorp.id, courseId: wmi.id } },
      update: {},
      create: {
        certificateNo: "ABS-2026-0201",
        userId: studentCorp.id,
        courseId: wmi.id,
        score: 100,
        issuedAt: new Date("2026-12-05T15:00:00Z"),
      },
    });
  }

  // Siti (Umum) has a PENDING manual transfer order for Masterclass Saham (so Admin can approve in Dashboard!)
  if (stockPro) {
    await prisma.order.upsert({
      where: { invoiceNo: "INV-2026-0003" },
      update: {},
      create: {
        invoiceNo: "INV-2026-0003",
        userId: studentPublic.id,
        courseId: stockPro.id,
        tierLabel: "Reguler / Umum",
        baseAmount: 1499000,
        discountAmount: 299800,
        finalAmount: 1199200,
        voucherCode: "ABSOLFIN-20",
        status: "PENDING",
        paymentMethod: "TRANSFER_MANUAL",
        paymentNote: "Transfer BCA a.n. Siti Rahmawati",
      },
    });
  }

  console.log("Seed v2 completed:", {
    admin: admin.email,
    instructor: instructor.email,
    courses: createdCourses.map((c) => c.slug),
    vouchers: vouchersData.map((v) => v.code),
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
