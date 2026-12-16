import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Source_Serif_4, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Absolfin Academy — LMS Pelatihan Pasar Modal Indonesia",
  description:
    "Platform Learning Management System resmi Absolfin untuk pelatihan pasar modal, analisis fundamental, dan manajemen portofolio bagi umum, mahasiswa, dan korporat.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${sourceSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <a href="#konten-utama" className="skip-link">
          Lewati ke konten utama
        </a>
        <Navbar user={user} />
        <main id="konten-utama" tabIndex={-1} style={{ flex: 1 }}>
          {children}
        </main>
        <footer className="site-footer">
          <div className="container footer-inner">
            <div>
              <strong style={{ color: "var(--ink-primary)" }}>Absolfin Academy</strong>{" "}
              — Platform Pelatihan Pasar Modal untuk Umum, Mahasiswa &amp; Korporat.
            </div>
            <div>© {new Date().getFullYear()} Absolfin. Seluruh hak cipta dilindungi.</div>
          </div>
        </footer>
      </body>
    </html>
  );
}
