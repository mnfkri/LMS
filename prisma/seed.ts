import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("absolfin123", 10);

  // 1. Seed Users (Admin, Instructor, Students across segments)
  const admin = await prisma.user.upsert({
    where: { email: "admin@absolfin.id" },
    update: {},
    create: {
      name: "Dimas Mahendra",
      email: "admin@absolfin.id",
      passwordHash,
      role: "ADMIN",
      segment: "KORPORAT",
      organization: "Absolfin Academy",
    },
  });

  const instructor = await prisma.user.upsert({
    where: { email: "instruktur@absolfin.id" },
    update: {},
    create: {
      name: "Raka Pratama, CFA",
      email: "instruktur@absolfin.id",
      passwordHash,
      role: "INSTRUCTOR",
      segment: "KORPORAT",
      organization: "Absolfin Research & Advisory",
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
      organization: "Universitas Indonesia",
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
      organization: "PT Nusantara Energi Tbk",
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

  // 2. Seed Courses with Modules, Lessons, and Quizzes
  const coursesData = [
    {
      slug: "fondasi-pasar-modal-indonesia",
      title: "Fondasi Pasar Modal Indonesia & Mekanisme BEI",
      subtitle: "Panduan menyeluruh memahami ekosistem OJK, BEI, KPEI, KSEI, serta transaksi saham pertama secara aman.",
      description:
        "Program dasar yang dirancang bagi masyarakat umum dan investor pemula untuk memahami struktur pasar modal Indonesia, legalitas instrumen investasi, mekanisme perdagangan di Bursa Efek Indonesia (BEI), hingga manajemen risiko pribadi sebelum menempatkan modal.",
      level: "PEMULA",
      audience: "UMUM",
      category: "Pasar Modal Dasar",
      durationHours: 4,
      thumbnail: "/images/course-pasar-modal.jpg",
      modules: [
        {
          order: 1,
          title: "Ekosistem & Regulasi Pasar Modal Indonesia",
          description: "Mengenal peran regulator dan Self-Regulatory Organization (SRO) yang melindungi investor.",
          lessons: [
            {
              order: 1,
              title: "Struktur Pasar Modal: OJK, BEI, KPEI, dan KSEI",
              type: "VIDEO",
              durationMin: 18,
              videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
              content: `### Mengapa Memahami Ekosistem Itu Penting?
Sebelum bertransaksi di pasar modal, investor wajib memahami siapa yang mengawasi dana dan efek yang dimiliki.

**1. Otoritas Jasa Keuangan (OJK)**
Lembaga independen yang mengatur, mengawasi, dan melindungi konsumen di sektor jasa keuangan termasuk pasar modal.

**2. Self-Regulatory Organization (SRO)**
- **BEI (Bursa Efek Indonesia)**: Menyelenggarakan sistem perdagangan efek yang teratur, wajar, dan efisien.
- **KPEI (Kliring Penjaminan Efek Indonesia)**: Menjamin penyelesaian transaksi bursa agar tidak terjadi gagal bayar/gagal serah.
- **KSEI (Kustodian Sentral Efek Indonesia)**: Menyimpan catatan kepemilikan efek secara elektronik melalui **SID (Single Investor Identification)** dan **SRE (Sub Rekening Efek)**.

> **Poin Kunci**: Saham yang Anda beli tidak disimpan di perusahaan sekuritas, melainkan tercatat atas nama Anda di KSEI.`,
            },
            {
              order: 2,
              title: "Mengenal Instrumen: Saham, Obligasi, Reksa Dana & ETF",
              type: "ARTICLE",
              durationMin: 15,
              content: `### Perbandingan Instrumen Utama Pasar Modal

| Instrumen | Karakteristik Imbal Hasil | Profil Risiko | Cocok Untuk |
| :--- | :--- | :--- | :--- |
| **Saham** | Capital gain & Dividen | Tinggi | Jangka panjang (> 5 tahun) |
| **Obligasi / SBN** | Kupon berkala & Capital gain | Rendah – Menengah | Pendapatan tetap & stabilitas |
| **Reksa Dana** | Dikelola Manajer Investasi | Bervariasi (Pasar Uang – Saham) | Investor yang butuh diversifikasi praktis |
| **ETF** | Seperti Reksa Dana, diperdagangkan real-time di bursa | Menengah – Tinggi | Investor indeks biaya rendah |

Memahami korelasi antara **risiko** dan **imbal hasil (risk-return tradeoff)** adalah langkah pertama membangun portofolio yang sehat.`,
            },
          ],
        },
        {
          order: 2,
          title: "Mekanisme Perdagangan & Manajemen Risiko Ritel",
          description: "Cara membaca Order Book, fraksi harga, jam bursa, dan alokasi dana dingin.",
          lessons: [
            {
              order: 1,
              title: "Membaca Order Book, Fraksi Harga & Jam Bursa BEI",
              type: "DOCUMENT",
              durationMin: 20,
              attachmentName: "Panduan-Fraksi-Harga-BEI-2026.pdf",
              content: `### Mekanisme Transaksi di Bursa Efek Indonesia
1. **Satuan Perdagangan**: 1 Lot = **100 lembar saham**.
2. **Bid & Offer (Ask)**:
   - **Bid**: Antrean harga beli dari investor.
   - **Offer/Ask**: Antrean harga jual dari penjual.
3. **Fraksi Harga (Tick Size)**:
   - Harga < Rp200: fraksi Rp1
   - Rp200 – < Rp500: fraksi Rp2
   - Rp500 – < Rp2.000: fraksi Rp5
   - Rp2.000 – < Rp5.000: fraksi Rp10
   - >= Rp5.000: fraksi Rp25
4. **Penyelesaian Transaksi (Settlement)**: Berlaku **T+2** (2 hari bursa setelah transaksi terjadi).`,
            },
            {
              order: 2,
              title: "Prinsip Dana Dingin & Menghindari Investasi Bodong",
              type: "ARTICLE",
              durationMin: 12,
              content: `### Checklist Keamanan Investor Pemula (2L: Legal & Logis)
Sebelum menempatkan dana di instrumen apa pun:
- **Legal**: Pastikan perusahaan sekuritas atau manajer investasi terdaftar dan berizin OJK.
- **Logis**: Waspadai janji imbal hasil tetap tinggi tanpa risiko (misal 10% per bulan pasti).
- **Dana Dingin**: Gunakan dana di luar dana darurat (minimal 3–6 bulan pengeluaran) dan kebutuhan rutin bulanan.
- **Diversifikasi**: Hindari menempatkan 100% dana pada satu emiten saja.`,
            },
          ],
        },
      ],
      quiz: {
        title: "Ujian Akhir: Fondasi Pasar Modal Indonesia",
        passingScore: 75,
        timeLimitMin: 15,
        questions: [
          {
            order: 1,
            prompt: "Lembaga SRO yang bertugas menyimpan catatan kepemilikan efek investor secara elektronik melalui SID adalah...",
            options: ["BEI", "KSEI", "KPEI", "Bank Indonesia"],
            correctIndex: 1,
            explanation: "KSEI (Kustodian Sentral Efek Indonesia) mengelola penyimpanan efek secara scriptless dan menerbitkan SID bagi setiap investor.",
          },
          {
            order: 2,
            prompt: "Berapa jumlah lembar saham dalam 1 Lot pada perdagangan di Bursa Efek Indonesia?",
            options: ["10 lembar", "50 lembar", "100 lembar", "500 lembar"],
            correctIndex: 2,
            explanation: "Sejak penyederhanaan satuan perdagangan di BEI, 1 Lot setara dengan 100 lembar saham.",
          },
          {
            order: 3,
            prompt: "Siklus penyelesaian transaksi (settlement) saham di pasar reguler BEI saat ini adalah...",
            options: ["T+0", "T+1", "T+2", "T+3"],
            correctIndex: 2,
            explanation: "BEI menerapkan siklus settlement T+2, artinya penyerahan dana dan efek diselesaikan 2 hari bursa setelah transaksi.",
          },
          {
            order: 4,
            prompt: "Untuk saham dengan rentang harga Rp500 hingga di bawah Rp2.000, berapakah fraksi harga (tick size) yang berlaku?",
            options: ["Rp1", "Rp2", "Rp5", "Rp10"],
            correctIndex: 2,
            explanation: "Rentang harga Rp500 hingga < Rp2.000 menggunakan fraksi harga Rp5.",
          },
        ],
      },
    },
    {
      slug: "analisis-fundamental-valuasi-emiten",
      title: "Analisis Fundamental & Valuasi Emiten Saham",
      subtitle: "Bedah laporan keuangan tahunan, rasio profitabilitas, dan metode valuasi relatif untuk menilai harga wajar saham.",
      description:
        "Dirancang khusus bagi mahasiswa ekonomi/bisnis dan investor aktif yang ingin menganalisis kesehatan bisnis emiten secara objektif menggunakan laporan keuangan (Laba Rugi, Neraca, Arus Kas) serta menentukan margin of safety.",
      level: "MENENGAH",
      audience: "MAHASISWA",
      category: "Analisis Fundamental",
      durationHours: 6,
      thumbnail: "/images/course-fundamental.jpg",
      modules: [
        {
          order: 1,
          title: "Membaca Tiga Laporan Keuangan Utama",
          description: "Memahami keterkaitan Laba Rugi, Neraca, dan Laporan Arus Kas emiten BEI.",
          lessons: [
            {
              order: 1,
              title: "Anatomi Laporan Laba Rugi & Kualitas Pendapatan",
              type: "VIDEO",
              durationMin: 22,
              videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
              content: `### Menilai Kualitas Laba Emiten
Tidak semua kenaikan laba bersih menandakan bisnis inti bertumbuh sehat. Perhatikan struktur berikut:
1. **Pendapatan (Revenue)**: Apakah pertumbuhan didorong volume penjualan atau sekadar kenaikan harga?
2. **Gross Profit Margin (GPM)**: Mengukur kekuatan harga (pricing power) dan efisiensi biaya produksi.
3. **Operating Profit (EBIT)**: Menunjukkan kinerja operasional murni sebelum beban bunga dan pajak.
4. **Net Profit Margin (NPM)**: Cek apakah ada pendapatan non-operasional (one-off gain) seperti penjualan aset.`,
            },
            {
              order: 2,
              title: "Neraca & Laporan Arus Kas: Mendeteksi Kesehatan Kas",
              type: "ARTICLE",
              durationMin: 20,
              content: `### Cash is Fact, Profit is Opinion
Sebuah emiten dapat mencatat laba akuntansi tinggi namun kesulitan membayar utang jatuh tempo bila arus kas operasinya negatif.

- **Operating Cash Flow (OCF)**: Harus konsisten positif dan idealnya sejalan atau lebih besar dari laba bersih.
- **Free Cash Flow (FCF)** = OCF − Capital Expenditure (CapEx). FCF yang kuat memungkinkan emiten membayar dividen berkelanjutan dan melunasi utang.
- **Debt to Equity Ratio (DER)**: Bandingkan total liabilitas berbunga terhadap ekuitas, khususnya pada industri non-perbankan.`,
            },
          ],
        },
        {
          order: 2,
          title: "Rasio Kunci & Valuasi Relatif",
          description: "Menggunakan PER, PBV, ROE, dan perbandingan peer-group pada indeks LQ45.",
          lessons: [
            {
              order: 1,
              title: "Rasio Profitabilitas & Valuasi: ROE, PER, dan PBV",
              type: "DOCUMENT",
              durationMin: 25,
              attachmentName: "Template-Rasio-Valuasi-Emiten.xlsx",
              content: `### Kerangka Rasio Fundamental
- **ROE (Return on Equity)** = Laba Bersih / Ekuitas. Menunjukkan efisiensi manajemen menghasilkan laba dari modal pemegang saham (benchmark sehat > 15%).
- **PER (Price to Earnings Ratio)** = Harga Saham / EPS. Cocok untuk emiten dengan laba stabil (sektor konsumsi, telekomunikasi).
- **PBV (Price to Book Value)** = Harga Saham / BVPS. Sangat relevan untuk emiten perbankan dan sektor siklikal.

Selalu bandingkan rasio emiten dengan **rata-rata historis 5 tahunnya** serta **rata-rata kompetitor di sektor yang sama**.`,
            },
            {
              order: 2,
              title: "Studi Kasus: Margin of Safety & Katalog Risiko",
              type: "ARTICLE",
              durationMin: 18,
              content: `### Menerapkan Margin of Safety (MoS)
Valuasi selalu mengandung asumsi tentang masa depan. **Margin of Safety** adalah selisih antara estimasi nilai intrinsik dengan harga pasar saat ini.
- Jika nilai wajar saham dihitung Rp4.000 dan harga pasar Rp3.000, maka MoS = **25%**.
- Semakin tinggi ketidakpastian bisnis, semakin besar Margin of Safety yang diperlukan investor.`,
            },
          ],
        },
      ],
      quiz: {
        title: "Ujian Akhir: Analisis Fundamental & Valuasi",
        passingScore: 75,
        timeLimitMin: 20,
        questions: [
          {
            order: 1,
            prompt: "Rasio yang paling umum digunakan sebagai acuan utama valuasi emiten sektor perbankan adalah...",
            options: ["Inventory Turnover", "PBV & ROE", "Price to Sales", "EV/EBITDA"],
            correctIndex: 1,
            explanation: "Aset dan liabilitas bank sebagian besar berbentuk instrumen keuangan bernilai wajar, sehingga PBV dikombinasikan dengan ROE menjadi indikator paling relevan.",
          },
          {
            order: 2,
            prompt: "Free Cash Flow (FCF) dihitung dengan rumus...",
            options: [
              "Laba Bersih + Dividen",
              "Operating Cash Flow dikurangi Capital Expenditure (CapEx)",
              "Total Aset dikurangi Total Liabilitas",
              "Pendapatan dikurangi Beban Pokok Penjualan",
            ],
            correctIndex: 1,
            explanation: "FCF mengukur kas bebas yang tersisa setelah perusahaan membiayai belanja modal (CapEx) dari arus kas operasinya.",
          },
          {
            order: 3,
            prompt: "Jika nilai intrinsik sebuah saham diestimasi Rp5.000 dan harga pasar saat ini Rp3.500, maka Margin of Safety-nya adalah...",
            options: ["15%", "25%", "30%", "42%"],
            correctIndex: 2,
            explanation: "MoS = (5.000 - 3.500) / 5.000 = 1.500 / 5.000 = 30%.",
          },
          {
            order: 4,
            prompt: "Mengapa investor perlu memeriksa Operating Cash Flow (OCF) di samping Laba Bersih?",
            options: [
              "Untuk memastikan laba akuntansi benar-benar terealisasi menjadi arus kas masuk",
              "Karena OCF menentukan fraksi harga saham di BEI",
              "Agar bisa menghitung jumlah lot saham beredar",
              "Untuk mengetahui jam perdagangan bursa",
            ],
            correctIndex: 0,
            explanation: "Laba bersih berbasis akrual bisa terlihat tinggi meski piutang belum tertagih; OCF memverifikasi realisasi kas operasional.",
          },
        ],
      },
    },
    {
      slug: "manajemen-portofolio-kepatuhan-korporat",
      title: "Manajemen Portofolio & Kepatuhan Pasar Modal Korporat",
      subtitle: "Strategi alokasi aset institusi, pengukuran risiko portofolio, serta tata kelola & kepatuhan regulasi OJK.",
      description:
        "Program eksekutif bagi tim treasury, divisi keuangan korporat, dan profesional pasar modal untuk merancang Investment Policy Statement (IPS), mengukur risk-adjusted return, serta menerapkan Good Corporate Governance (GCG).",
      level: "LANJUTAN",
      audience: "KORPORAT",
      category: "Korporat & Portofolio",
      durationHours: 8,
      thumbnail: "/images/course-portofolio.jpg",
      modules: [
        {
          order: 1,
          title: "Alokasi Aset Institusi & Pengukuran Risiko",
          description: "Menyusun IPS, diversifikasi lintas kelas aset, dan evaluasi kinerja berbasis risiko.",
          lessons: [
            {
              order: 1,
              title: "Menyusun Investment Policy Statement (IPS) Korporat",
              type: "DOCUMENT",
              durationMin: 25,
              attachmentName: "Framework-IPS-Treasury-Korporat.pdf",
              content: `### Komponen Wajib Investment Policy Statement (IPS)
Setiap perusahaan atau dana pensiun yang mengelola likuiditas di pasar modal memerlukan IPS sebagai pagar tata kelola:
1. **Tujuan Investasi**: Target imbal hasil dan toleransi risiko (Risk Capacity vs Risk Willingness).
2. **Batasan Likuiditas & Horizon Waktu**: Kesesuaian jatuh tempo instrumen dengan kewajiban arus kas perusahaan.
3. **Alokasi Aset Strategis (SAA)**: Bobot maksimum pada Pasar Uang, Obligasi Korporat/Pemerintah, dan Ekuitas.
4. **Mekanisme Rebalancing**: Ambang batas deviasi bobot portofolio yang memicu penyeimbangan ulang.`,
            },
            {
              order: 2,
              title: "Sharpe Ratio, Beta, dan Maximum Drawdown",
              type: "VIDEO",
              durationMin: 24,
              videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
              content: `### Mengukur Kinerja Berbasis Risiko (Risk-Adjusted Return)
Return absolut 15% tidak otomatis lebih baik dari 11% jika volatilitasnya jauh lebih ekstrem.
- **Sharpe Ratio** = (Return Portofolio − Risk-Free Rate) / Standar Deviasi. Semakin tinggi, semakin efisien kompensasi imbal hasil per unit risiko.
- **Beta (β)**: Mengukur sensitivitas portofolio terhadap pergerakan IHSG.
- **Maximum Drawdown (MDD)**: Penurunan puncak-ke-lembah terdalam yang pernah dialami portofolio.`,
            },
          ],
        },
        {
          order: 2,
          title: "Tata Kelola (GCG) & Kepatuhan Regulasi Pasar Modal",
          description: "Keterbukaan informasi, pencegahan insider trading, dan pelaporan berkala emiten.",
          lessons: [
            {
              order: 1,
              title: "Keterbukaan Informasi & Pencegahan Insider Trading",
              type: "ARTICLE",
              durationMin: 20,
              content: `### Prinsip Kepatuhan di Pasar Modal
Berdasarkan UU Pasar Modal dan peraturan OJK:
- **Fakta Material**: Setiap informasi atau peristiwa penting yang dapat memengaruhi harga efek wajib disampaikan ke publik secara setara dan tepat waktu.
- **Larangan Insider Trading**: Orang dalam dilarang bertransaksi efek menggunakan informasi material yang belum tersedia bagi publik.
- **Chinese Wall**: Pemisahan arus informasi sensitif antar divisi di lembaga jasa keuangan dan korporat.`,
            },
            {
              order: 2,
              title: "Audit Internal Portofolio & Pelaporan Komite Investasi",
              type: "ARTICLE",
              durationMin: 18,
              content: `### Siklus Pelaporan Komite Investasi
Pelaporan berkala yang transparan mencakup:
- Kepatuhan terhadap limit eksposur per emiten dan peringkat kredit obligasi (misal minimal idAA-).
- Atribusi kinerja terhadap benchmark (IHSG, INDOBeX).
- Stress testing skenario kenaikan suku bunga acuan BI-Rate terhadap valuasi portofolio obligasi (durasi).`,
            },
          ],
        },
      ],
      quiz: {
        title: "Ujian Akhir: Manajemen Portofolio & Kepatuhan Korporat",
        passingScore: 75,
        timeLimitMin: 25,
        questions: [
          {
            order: 1,
            prompt: "Dokumen tata kelola yang menetapkan tujuan investasi, toleransi risiko, serta batasan alokasi aset institusi disebut...",
            options: ["Prospektus IPO", "Investment Policy Statement (IPS)", "Annual Report", "Order Book"],
            correctIndex: 1,
            explanation: "IPS menjadi pedoman resmi komite investasi dan tim treasury dalam mengambil keputusan alokasi aset serta rebalancing.",
          },
          {
            order: 2,
            prompt: "Metrik yang mengukur kelebihan imbal hasil di atas suku bunga bebas risiko per unit volatilitas total adalah...",
            options: ["PER", "Sharpe Ratio", "Current Ratio", "Dividend Yield"],
            correctIndex: 1,
            explanation: "Sharpe Ratio = (Rp - Rf) / σp, digunakan secara luas untuk mengevaluasi efisiensi risk-adjusted return.",
          },
          {
            order: 3,
            prompt: "Tindakan bertransaksi efek dengan memanfaatkan informasi material yang belum diumumkan kepada publik disebut...",
            options: ["Rebalancing", "Arbitrase", "Insider Trading", "Dollar Cost Averaging"],
            correctIndex: 2,
            explanation: "Insider trading melanggar prinsip keterbukaan dan keadilan pasar modal serta dilarang oleh UU Pasar Modal dan OJK.",
          },
          {
            order: 4,
            prompt: "Jika suku bunga acuan naik signifikan, dampak langsung terhadap harga obligasi berbunga tetap yang sudah beredar adalah...",
            options: [
              "Harga obligasi cenderung turun",
              "Harga obligasi pasti naik",
              "Kupon obligasi otomatis berubah",
              "Tidak ada pengaruh sama sekali",
            ],
            correctIndex: 0,
            explanation: "Harga obligasi bergerak berlawanan arah (invers) dengan pergerakan tingkat suku bunga pasar.",
          },
        ],
      },
    },
  ];

  const createdCourses: Array<{ id: string; slug: string; lessonIds: string[]; quizId: string }> = [];

  for (const c of coursesData) {
    const existing = await prisma.course.findUnique({
      where: { slug: c.slug },
      include: {
        modules: { include: { lessons: true } },
        quiz: true,
      },
    });

    if (existing) {
      createdCourses.push({
        id: existing.id,
        slug: existing.slug,
        lessonIds: existing.modules.flatMap((m) => m.lessons.map((l) => l.id)),
        quizId: existing.quiz?.id ?? "",
      });
      continue;
    }

    const course = await prisma.course.create({
      data: {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        level: c.level,
        audience: c.audience,
        category: c.category,
        durationHours: c.durationHours,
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
                type: l.type,
                durationMin: l.durationMin,
                content: l.content,
                videoUrl: "videoUrl" in l ? l.videoUrl : null,
                attachmentName: "attachmentName" in l ? l.attachmentName : null,
              })),
            },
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
        modules: { include: { lessons: true } },
        quiz: true,
      },
    });

    createdCourses.push({
      id: course.id,
      slug: course.slug,
      lessonIds: course.modules.flatMap((m) => m.lessons.map((l) => l.id)),
      quizId: course.quiz?.id ?? "",
    });
  }

  // 3. Seed realistic enrollments, progress, quiz attempts, and certificates
  const course1 = createdCourses[0];
  const course2 = createdCourses[1];
  const course3 = createdCourses[2];

  // Nadia (Mahasiswa) completed Course 1 with certificate, and is 50% through Course 2
  if (course1) {
    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: studentMain.id, courseId: course1.id } },
      update: {},
      create: {
        userId: studentMain.id,
        courseId: course1.id,
        progressPct: 100,
        completedAt: new Date("2026-12-02T10:30:00Z"),
      },
    });

    for (const lessonId of course1.lessonIds) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: studentMain.id, lessonId } },
        update: {},
        create: {
          userId: studentMain.id,
          lessonId,
          completed: true,
          completedAt: new Date("2026-12-02T09:45:00Z"),
        },
      });
    }

    const existingAttempt = await prisma.quizAttempt.findFirst({
      where: { userId: studentMain.id, quizId: course1.quizId },
    });
    if (!existingAttempt && course1.quizId) {
      await prisma.quizAttempt.create({
        data: {
          userId: studentMain.id,
          quizId: course1.quizId,
          score: 100,
          passed: true,
          answersJson: JSON.stringify([1, 2, 2, 2]),
        },
      });
    }

    await prisma.certificate.upsert({
      where: { userId_courseId: { userId: studentMain.id, courseId: course1.id } },
      update: {},
      create: {
        certificateNo: "ABS-2026-0101",
        userId: studentMain.id,
        courseId: course1.id,
        score: 100,
        issuedAt: new Date("2026-12-02T10:30:00Z"),
      },
    });
  }

  if (course2) {
    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: studentMain.id, courseId: course2.id } },
      update: {},
      create: {
        userId: studentMain.id,
        courseId: course2.id,
        progressPct: 50,
      },
    });

    for (const lessonId of course2.lessonIds.slice(0, 2)) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: studentMain.id, lessonId } },
        update: {},
        create: {
          userId: studentMain.id,
          lessonId,
          completed: true,
          completedAt: new Date("2026-12-05T14:20:00Z"),
        },
      });
    }
  }

  // Budi (Korporat) completed Course 3 with certificate
  if (course3) {
    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: studentCorp.id, courseId: course3.id } },
      update: {},
      create: {
        userId: studentCorp.id,
        courseId: course3.id,
        progressPct: 100,
        completedAt: new Date("2026-12-04T16:10:00Z"),
      },
    });
    for (const lessonId of course3.lessonIds) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: studentCorp.id, lessonId } },
        update: {},
        create: {
          userId: studentCorp.id,
          lessonId,
          completed: true,
          completedAt: new Date("2026-12-04T15:50:00Z"),
        },
      });
    }
    const existingCorpAttempt = await prisma.quizAttempt.findFirst({
      where: { userId: studentCorp.id, quizId: course3.quizId },
    });
    if (!existingCorpAttempt && course3.quizId) {
      await prisma.quizAttempt.create({
        data: {
          userId: studentCorp.id,
          quizId: course3.quizId,
          score: 75,
          passed: true,
          answersJson: JSON.stringify([1, 1, 2, 1]),
        },
      });
    }
    await prisma.certificate.upsert({
      where: { userId_courseId: { userId: studentCorp.id, courseId: course3.id } },
      update: {},
      create: {
        certificateNo: "ABS-2026-0102",
        userId: studentCorp.id,
        courseId: course3.id,
        score: 75,
        issuedAt: new Date("2026-12-04T16:10:00Z"),
      },
    });
  }

  // Siti (Umum) enrolled in Course 1 at 75%
  if (course1) {
    await prisma.enrollment.upsert({
      where: { userId_courseId: { userId: studentPublic.id, courseId: course1.id } },
      update: {},
      create: {
        userId: studentPublic.id,
        courseId: course1.id,
        progressPct: 75,
      },
    });
    for (const lessonId of course1.lessonIds.slice(0, 3)) {
      await prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId: studentPublic.id, lessonId } },
        update: {},
        create: {
          userId: studentPublic.id,
          lessonId,
          completed: true,
          completedAt: new Date("2026-12-06T11:00:00Z"),
        },
      });
    }
  }

  console.log("Seed completed:", {
    admin: admin.email,
    instructor: instructor.email,
    students: [studentMain.email, studentCorp.email, studentPublic.email],
    courses: createdCourses.map((c) => c.slug),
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
