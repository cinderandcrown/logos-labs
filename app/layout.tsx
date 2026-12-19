import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const SITE_URL = "https://logoslabs.cinderandcrown.si";
const SITE_NAME = "LOGOS Quantum Labs";
const SITE_DESCRIPTION =
  "LOGOS Quantum Labs, a division of Cinder & Crown LLC: open-source quantum research with verified IBM Kingston CHSH receipts, interactive Bell labs, and a 156-qubit Heron r2 explorer.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "LOGOS Quantum Labs // Quantum Research",
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "Cinder & Crown LLC", url: "https://cinderandcrown.si" }],
  creator: "LOGOS Quantum Labs, a division of Cinder & Crown LLC",
  publisher: "Cinder & Crown LLC",
  openGraph: {
    title: "LOGOS Quantum Labs // Quantum Research",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "LOGOS Quantum Labs // Quantum Research",
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-transparent text-[#F4F6F9]">
        <div className="scanlines" aria-hidden="true" />
        {children}
      </body>
    </html>
  );
}
