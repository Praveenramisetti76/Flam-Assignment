import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "High-Performance Real-Time Dashboard",
  description: "A hardware-accelerated dashboard rendering 10,000+ data points at 60 FPS in real-time using Next.js 15, Canvas, and Web Workers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

