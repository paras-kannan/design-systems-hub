import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import SiteFooter from "@/components/SiteFooter";
import "./globals.css";

// Defines --font-geist everywhere; only themed pages use it (see .paper in globals.css).
const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  metadataBase: new URL("https://designcodex.dev"),
  title: { default: "Design Codex", template: "%s · Design Codex" },
  description: "A visual field guide to 155+ public design systems. Compare components, tokens, Figma kits, frameworks and maintenance health in one place.",
  openGraph: { siteName: "Design Codex", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={geist.variable}>
      <body>
        {children}
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
