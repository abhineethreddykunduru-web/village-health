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
  themeColor: "#07111f",
  viewportFit: "cover",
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
