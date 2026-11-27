import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Vice Check · Which GTA 6 type are you?",
  description: "Eight questions, one verdict. A fan-made GTA 6 personality quiz.",
  openGraph: {
    title: "Vice Check · Which GTA 6 type are you?",
    description: "Eight questions, one verdict.",
    images: ["/api/og"],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0d0618", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main className="shell">{children}</main>
        <footer className="footer">
          Fan-made quiz. Not affiliated with Rockstar Games or Take-Two Interactive.{" "}
          <a href="/results">Live experiment receipt</a>
        </footer>
      </body>
    </html>
  );
}
