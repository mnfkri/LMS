// Admin-editable marketing content (testimonials, FAQ, clients, career paths). Pure helpers, no DB.

export type Testimonial = { name: string; role: string; company: string; program: string; rating: number; content: string };
export type FaqItem = { q: string; a: string };
export type ClientItem = { name: string; category: string };
export type CareerPath = {
  id: string;
  title: string;
  roleTitle: string;
  scopeSummary: string;
  careerPotentials: string[];
  targetIndustries: string[];
  mandatoryLicense: string;
  courseSlug: string; // optional link to an LMS course (ignored when no such published course)
  steps: string[];
};
export type SiteContent = {
  testimonials: Testimonial[];
  faqs: FaqItem[];
  clients: ClientItem[];
  careerPaths: CareerPath[];
};

export const LIMITS = { testimonials: 12, faqs: 20, clients: 24, careerPaths: 10, listItems: 10 };

export const DEFAULT_SITE_CONTENT: SiteContent = {
  testimonials: [
    { name: "Dandytra", role: "Equity Sales & Investment Specialist", company: "Sekuritas Nasional", program: "Sertifikasi WPPE", rating: 5, content: "Pelatihan dengan Absolfin sangat menyenangkan sekali dan fleksibel. Belajar (lagi) ilmu Investasi dari praktisi yang berpengalaman itu perlu dan pada akhirnya sangat membantu saya untuk lulus ujian sertifikasi pasar modal." },
    { name: "Yudi", role: "Portfolio Manager", company: "Asset Management Institution", program: "Sertifikasi WMI", rating: 5, content: "Persiapan WMI di Absolfin sangat komprehensif sekali baik dari cara penyusunan kertas kerja dan pendampingan asesmen uji tertulis. Mentor mendampingi sampai benar-benar paham logika alokasi aset dan regulasi OJK." },
    { name: "Lina Lie", role: "Corporate Investment Officer", company: "Dana Pensiun Swasta", program: "Sertifikasi WMI", rating: 5, content: "ABSOLFIN memiliki program sertifikasi WMI yang sesuai dan tepat untuk dipilih oleh professional ataupun yang masih awam dikarenakan pengajar yang sudah professional dan kurikulum yang sudah terstruktur dengan baik sehingga memudahkan saya dalam memahami materi yang diajarkan." },
    { name: "Theodore S. DeLavalle", role: "Treasury & Fixed Income Analyst", company: "Financial Institution", program: "Pelatihan Analisis Obligasi & WPEE", rating: 5, content: "Materi-materi yang diberikan oleh ABSOLFIN mudah dipahami, kurikulum yang diberikan juga sangat tepat sehingga sesuai dengan kenyataan industri di pasar modal. Pengajarnya pun sangat professional dan komunikatif." },
    { name: "Putri Anggraini", role: "Priority Banking Relationship Manager", company: "Bank BUMN", program: "Sertifikasi WAPERD", rating: 5, content: "Berkat bank soal prediksi dan bimbingan intensif asesmen Absolfin yang akurat, saya berhasil lulus ujian WAPERD dalam 1 kali percobaan dengan skor di atas 90. Pendampingan admin sangat responsif!" },
  ],
  faqs: [
    { q: "Apakah kurikulum dan sertifikasi di Absolfin resmi mengacu pada LSP IKEPAMI, BNSP, dan OJK?", a: "Ya, seluruh silabus dan kurikulum persiapan sertifikasi di Absolfin diselaraskan dengan Standar Kompetensi Kerja Nasional Indonesia (SKKNI Kepmenaker RI No. 20 Tahun 2024 Bidang Pasar Modal) serta kisi-kisi asesmen LSP IKEPAMI yang berlisensi BNSP dan diakui OJK untuk pengajuan izin profesi perorangan." },
    { q: "Apakah ada fasilitas jaminan atau garansi mengulang jika belum lulus ujian?", a: "Ya. Absolfin memberikan fasilitas Garansi Mengulang Gratis (Free Retake): peserta yang belum berhasil pada ujian asesmen pertama dapat mengikuti kembali kelas dan bimbingan latihan soal pada batch berikutnya tanpa biaya kursus tambahan sampai dinyatakan kompeten." },
    { q: "Bagaimana legalitas resmi badan hukum lembaga Absolfin?", a: "Absolfin beroperasi secara legal dengan badan hukum PT Salasa Inovasi Investama, dengan Sertifikat Pendaftaran Pendirian Kemenkumham RI Nomor: AHU-003671.AH.01.30.tahun 2022." },
    { q: "Bagaimana metode pembelajaran yang diterapkan?", a: "Metode hybrid fleksibel: sesi live interaktif via Zoom bersama praktisi berpengalaman, rekaman materi di LMS dengan akses 12 bulan, bank soal latihan ujian, serta pendampingan Kertas Kerja Portofolio 1-on-1." },
    { q: "Apakah ada bimbingan pembuatan Kertas Kerja untuk ujian WMI?", a: "Ya. Di kelas WMI tersedia pendampingan 1-on-1 dan bedah detail penyusunan Kertas Kerja Portofolio Investasi (Investment Policy Statement / IPS) hingga siap diujikan di depan asesor LSP IKEPAMI / BNSP." },
    { q: "Apakah Absolfin melayani pelatihan in-house untuk korporasi?", a: "Ya, Absolfin telah dipercaya institusi seperti Bank BRI, BNI Life, Heksa Life, Bank Sumut, Dapen Mandiri, dan Dapen Pusri untuk pelatihan in-house sertifikasi massal maupun manajemen risiko investasi." },
  ],
  clients: [
    { name: "Bank BRI", category: "BUMN Banking" },
    { name: "BNI Life", category: "Life Insurance" },
    { name: "Heksa Life", category: "Insurance" },
    { name: "YKP BNI", category: "Yayasan Kesejahteraan" },
    { name: "YKP Permata", category: "Yayasan Dana" },
    { name: "Bank Sumut", category: "Regional Bank" },
    { name: "Dapen Mandiri", category: "Pension Fund" },
    { name: "Dapen Pusri", category: "Pension Fund" },
  ],
  careerPaths: [
    { id: "wmi", title: "Wakil Manajer Investasi (WMI)", roleTitle: "Portfolio Manager & Pengelola Investasi", scopeSummary: "Kewenangan mengelola portofolio efek nasabah dan Reksa Dana secara profesional di Manajer Investasi.", careerPotentials: ["Portfolio Manager Reksa Dana Saham, Campuran & Pendapatan Tetap", "Chief Investment Officer (CIO) Perusahaan Asset Management", "Pengelola Investasi Dana Pensiun & Perusahaan Asuransi", "Macro Investment Strategist & Head of Asset Allocation"], targetIndustries: ["Perusahaan Manajer Investasi", "Lembaga Pengelola Dana Pensiun", "Perusahaan Asuransi Jiwa & Reasuransi", "Family Office"], mandatoryLicense: "Lisensi WMI OJK (Uji Asesmen & Kertas Kerja LSP IKEPAMI / BNSP)", courseSlug: "sertifikasi-wmi", steps: ["Kuasai dasar analisis fundamental, valuasi aset, dan regulasi pasar modal", "Pelajari teori portofolio modern, alokasi aset, dan manajemen risiko", "Bimbingan 1-on-1 pembuatan Kertas Kerja Portofolio", "Lulus uji tertulis dan wawancara asesor LSP IKEPAMI / BNSP", "Ajukan izin orang perseorangan WMI ke OJK"] },
    { id: "wppe", title: "Wakil Perantara Pedagang Efek (WPPE)", roleTitle: "Equity Sales Trader, Brokerage & Dealing Room", scopeSummary: "Kewenangan bertransaksi efek saham dan obligasi atas nama nasabah di bursa serta peran dealing room sekuritas.", careerPotentials: ["Institutional Equity Dealer & Head of Dealing Room", "Equity Research Analyst", "Senior Retail Brokerage Officer & Investment Specialist", "Fixed Income & Money Market Trader di Treasury Perbankan"], targetIndustries: ["Perusahaan Sekuritas Anggota Bursa", "Divisi Treasury Bank", "FinTech Online Trading", "Lembaga Riset Pasar Modal"], mandatoryLicense: "Lisensi WPPE OJK (Standar LSP IKEPAMI / BNSP)", courseSlug: "sertifikasi-wppe", steps: ["Pahami mekanisme perdagangan, kliring KPEI, dan penyelesaian KSEI", "Kuasai analisis fundamental, teknikal, dan hukum pasar modal", "Latihan soal prediksi ujian WPPE", "Lulus ujian kompetensi LSP IKEPAMI / BNSP", "Penerbitan izin perseorangan WPPE dari OJK"] },
    { id: "waperd", title: "Wakil Agen Penjual Efek Reksadana (WAPERD)", roleTitle: "Wealth Management & Priority Banking Specialist", scopeSummary: "Kewenangan memasarkan instrumen Reksa Dana dan memberikan rekomendasi perencanaan keuangan nasabah.", careerPotentials: ["Priority Banking Relationship Manager", "Mutual Fund Product Specialist", "Private Wealth Banker", "FinTech Investment Product Specialist"], targetIndustries: ["Bank BUMN, swasta nasional, dan asing", "Platform FinTech APERD", "Firma Wealth Advisory", "Perusahaan Asuransi Unit Link"], mandatoryLicense: "Lisensi WAPERD OJK (Diuji LSP IKEPAMI / BNSP)", courseSlug: "sertifikasi-waperd", steps: ["Pahami struktur produk Reksa Dana dan profil risiko investor", "Pelajari prospektus, NAB, dan kepatuhan perlindungan nasabah OJK", "Latihan soal tryout komprehensif WAPERD", "Lulus uji asesmen lisensi WAPERD di LSP IKEPAMI", "Penerbitan izin APERD"] },
    { id: "wpee", title: "Wakil Penjamin Emisi Efek (WPEE)", roleTitle: "Investment Banker & Underwriting Specialist", scopeSummary: "Kewenangan memimpin penjaminan emisi IPO saham, emisi obligasi korporasi, dan sindikasi penjaminan emisi.", careerPotentials: ["Investment Banking Associate / Vice President", "Lead Underwriter IPO Saham", "Debt Capital Market Specialist", "Corporate Finance Advisory & M&A Specialist"], targetIndustries: ["Divisi Investment Banking Sekuritas", "Boutique Corporate Finance", "Divisi M&A Konglomerasi", "Private Equity & Investment Holding"], mandatoryLicense: "Lisensi WPEE OJK (Standar LSP IKEPAMI / BNSP)", courseSlug: "", steps: ["Kuasai aspek legal emisi efek, prospektus, dan lembaga penunjang", "Pendalaman financial modeling, valuasi emiten, dan pricing IPO", "Manajemen risiko sindikasi penjaminan emisi", "Lulus uji komprehensif WPEE", "Penerbitan izin Penjamin Emisi Efek perseorangan dari OJK"] },
    { id: "masterclass-saham", title: "Analis Fundamental & Portofolio Saham", roleTitle: "Equity Research Analyst & Portofolio Investor", scopeSummary: "Keahlian praktis membaca laporan keuangan, membedah emiten, pemodelan DCF di Excel, dan valuasi intrinsik.", careerPotentials: ["Equity Research Analyst & Investment Writer", "Financial Modeler & Business Valuation Specialist", "Family Office Private Investment Specialist", "Full-Time Investor"], targetIndustries: ["Kantor Riset Saham Independen", "Family Office", "Media Analisis Finansial & Edukasi", "Pengelolaan Portofolio Mandiri"], mandatoryLicense: "Sertifikat Pelatihan Absolfin (Masterclass Financial Modeling & Valuasi Saham)", courseSlug: "masterclass-analisis-fundamental-saham", steps: ["Bedah neraca, laba rugi, dan arus kas emiten", "Kuasai financial modeling Excel: proyeksi kinerja dan free cash flow", "Hitung nilai wajar saham dengan DCF dan relative valuation", "Gabungkan analisis fundamental dengan sektoral dan siklus makro", "Susun laporan riset saham terstruktur"] },
  ],
};

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
function strList(v: unknown, max = 200): string[] {
  return Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, LIMITS.listItems) : [];
}
function arr(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object") : [];
}

/** Sanitises content from the database / admin form. A missing section falls back to the default; an empty list is allowed. */
export function sanitizeSiteContent(input: unknown): SiteContent {
  const d = DEFAULT_SITE_CONTENT;
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return {
    testimonials: Array.isArray(o.testimonials)
      ? arr(o.testimonials)
          .map((t) => ({
            name: str(t.name, 80),
            role: str(t.role, 100),
            company: str(t.company, 100),
            program: str(t.program, 100),
            rating: Math.min(5, Math.max(1, Math.round(Number(t.rating)) || 5)),
            content: str(t.content, 600),
          }))
          .filter((t) => t.name && t.content)
          .slice(0, LIMITS.testimonials)
      : d.testimonials,
    faqs: Array.isArray(o.faqs)
      ? arr(o.faqs)
          .map((f) => ({ q: str(f.q, 200), a: str(f.a, 1200) }))
          .filter((f) => f.q && f.a)
          .slice(0, LIMITS.faqs)
      : d.faqs,
    clients: Array.isArray(o.clients)
      ? arr(o.clients)
          .map((c) => ({ name: str(c.name, 60), category: str(c.category, 60) }))
          .filter((c) => c.name)
          .slice(0, LIMITS.clients)
      : d.clients,
    careerPaths: Array.isArray(o.careerPaths)
      ? arr(o.careerPaths)
          .map((c, i) => ({
            id: str(c.id, 40).replace(/[^a-z0-9-]/gi, "") || `path-${i + 1}`,
            title: str(c.title, 120),
            roleTitle: str(c.roleTitle, 120),
            scopeSummary: str(c.scopeSummary, 300),
            careerPotentials: strList(c.careerPotentials),
            targetIndustries: strList(c.targetIndustries),
            mandatoryLicense: str(c.mandatoryLicense, 200),
            courseSlug: str(c.courseSlug, 120).replace(/[^a-z0-9-]/gi, ""),
            steps: strList(c.steps),
          }))
          .filter((c) => c.title)
          .slice(0, LIMITS.careerPaths)
      : d.careerPaths,
  };
}
