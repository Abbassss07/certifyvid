import type { Metadata } from "next";
import { Archivo, Newsreader, IBM_Plex_Mono } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CookieBanner from "@/components/CookieBanner";
import "./globals.css";

// Archivo: bold poster grotesk for the whole system.
// Newsreader is quarantined to the certificate document itself.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://certifyvid.vercel.app",
  ),
  title: "CertifyVid, Your YouTube learning, verified.",
  icons: { icon: "/icon.svg" },
  description:
    "Learn from YouTube. Get certified for it. Watch a video, pass a timed test, and earn a certificate anyone can verify.",
  openGraph: {
    title: "CertifyVid, Your YouTube learning, verified.",
    description:
      "Learn from YouTube. Get certified for it. Watch a video, pass a timed test, and earn a certificate anyone can verify.",
    siteName: "CertifyVid",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "CertifyVid, Your YouTube learning, verified.",
    description:
      "Learn from YouTube. Get certified for it. Watch a video, pass a timed test, and earn a certificate anyone can verify.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${newsreader.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-ink focus:px-5 focus:py-3 focus:font-medium focus:text-white"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" tabIndex={-1} className="flex-1">{children}</main>
        <Footer />
        <CookieBanner />
      </body>
    </html>
  );
}
