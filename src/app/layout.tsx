import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import QuoteTicker from "@/components/QuoteTicker";
import SiteChrome from "@/components/SiteChrome";

// Fonts are served from this site, not fetched from Google. That keeps athlete visits free of
// third-party requests, lets the build run with no network, and lets the app work offline later.
// All three are open fonts under the SIL Open Font License (see docs/DEPENDENCY_LICENSES.md).
const display = localFont({ src: "./fonts/anton-latin-400-normal.woff2", weight: "400", variable: "--font-display", display: "optional" });
const body = localFont({ src: "./fonts/inter-latin-wght-normal.woff2", weight: "100 900", variable: "--font-body", display: "optional" });
const mono = localFont({ src: "./fonts/jetbrains-mono-latin-wght-normal.woff2", weight: "100 800", variable: "--font-mono", display: "optional" });

export const metadata: Metadata = {
  title: "BTC Ballers - Basketball training in Dallas",
  description: "Believe. Train. Compete. Basketball training in Dallas with Coach T. It's bigger than basketball.",
  metadataBase: new URL("https://btcballers.fit"),
  openGraph: {
    title: "BTC Ballers - Basketball training in Dallas",
    description: "Believe. Train. Compete. It's bigger than basketball.",
    url: "https://btcballers.fit",
    siteName: "BTC Ballers",
    images: [{ url: "/og-quiz.png", width: 1200, height: 630, alt: "The BTC Ballers Basketball IQ Game" }],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BTC Ballers - Basketball training in Dallas",
    description: "Believe. Train. Compete. It's bigger than basketball.",
    images: ["/og-quiz.png"],
  },
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
  // lets an iPhone or iPad open BTC Ballers IQ full screen once it is added to the home screen
  appleWebApp: { capable: true, title: "BTC Ballers IQ", statusBarStyle: "black" },
};

// viewportFit "cover" lets the app use the whole screen on phones with a notch. The bars at the
// top and bottom keep clear of it with safe-area padding (see globals.css).
export const viewport: Viewport = { themeColor: "#0A0A0A", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="bg-btc-black text-btc-white font-body antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SportsActivityLocation",
              "name": "BTC Ballers",
              "description": "Basketball training in Dallas with Coach T. Believe. Train. Compete.",
              "url": "https://btcballers.fit",
              "email": "overtimeincorporated@gmail.com",
              "address": {
                "@type": "PostalAddress",
                "addressLocality": "Dallas",
                "addressRegion": "TX",
                "addressCountry": "US"
              },
              "sport": "Basketball",
              "slogan": "Believe. Train. Compete."
            })
          }}
        />
        <SiteChrome marketingNav={<Nav />} marketingFooter={<Footer />}>
          {children}
        </SiteChrome>
        <QuoteTicker />
      </body>
    </html>
  );
}
