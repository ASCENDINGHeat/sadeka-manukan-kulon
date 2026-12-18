import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SADEKA — Sistem Arsip & Pendataan Kelurahan Manukan Kulon",
  description:
    "Aplikasi internal pengarsipan dan pendataan Kelurahan Manukan Kulon, Kecamatan Tandes, Kota Surabaya.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased min-h-screen bg-gray-50 text-gray-900">
        {children}
      </body>
    </html>
  );
}
