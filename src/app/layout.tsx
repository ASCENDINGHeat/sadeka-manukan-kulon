import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sistem Arsip & Pendataan — Kelurahan Manukan Kulon",
  description:
    "Aplikasi internal pengarsipan dan pendataan Kelurahan Manukan Kulon, Kecamatan Tandes, Kota Surabaya.",
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var t = localStorage.getItem('sadeka_theme');
    if (t === 'monokrom' || t === 'navy' || t === 'emerald') {
      document.documentElement.dataset.theme = t;
    } else {
      document.documentElement.dataset.theme = 'monokrom';
    }
  } catch (e) {
    document.documentElement.dataset.theme = 'monokrom';
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {children}
      </body>
    </html>
  );
}
