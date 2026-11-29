import type { Metadata, Viewport } from "next";
import { Anton, Barlow_Condensed, Inter } from "next/font/google";
import Hud from "@/components/Hud";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const ui = Barlow_Condensed({ weight: ["500", "600", "700"], subsets: ["latin"], variable: "--font-ui", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Vice Check · Which GTA character are you?",
  description: "Twelve questions, one verdict. A fan-made GTA personality quiz with 20 characters from San Andreas to GTA 6.",
  openGraph: {
    title: "Vice Check · Which GTA character are you?",
    description: "Twelve questions, one verdict.",
    images: ["/api/og"],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#140a22", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${ui.variable} ${body.variable}`}>
      <body>
        <div className="fx-grain" aria-hidden />
        <div className="fx-scanlines" aria-hidden />
        <Hud />
        <main className="shell">{children}</main>
        <footer className="footer">
          Fan-made quiz. Not affiliated with Rockstar Games or Take-Two Interactive.{" "}
          <a href="/results">Live experiment receipt</a>
        </footer>
      </body>
    </html>
  );
}
