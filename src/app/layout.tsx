import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Village Health — Voice Early Disease Alert",
  description:
    "Mobile-friendly voice-first early disease signal app for ASHA workers and villagers, powered by Sarvam AI (Saaras STT, Bulbul TTS, Mayura Translate).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F7F3EA",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Anek+Latin:wght@500;600;700;800&family=Noto+Sans+Devanagari:wght@500;600;700;800&family=Noto+Sans+Kannada:wght@500;600;700;800&family=Noto+Sans+Malayalam:wght@500;600;700;800&family=Noto+Sans+Tamil:wght@500;600;700;800&family=Noto+Sans+Telugu:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
