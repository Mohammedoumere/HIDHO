import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "HIDHO — Connecting People. Across the World.",
  description:
    "HIDHO is a modern, secure group video conferencing platform for real-time video, audio, live chat, screen sharing, and effortless collaboration.",
  keywords: [
    "HIDHO",
    "video conferencing",
    "group video call",
    "online meetings",
    "screen sharing",
    "WebRTC",
    "LiveKit",
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFF8E9] text-[#003B2B]">
        {children}
      </body>
    </html>
  );
}
