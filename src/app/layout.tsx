import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "@/styles/globals.css";
import { ClientProviders } from "@/components/providers/ClientProviders";
import { JsonLd } from "@/components/seo/JsonLd";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
});

export const viewport: Viewport = {
  themeColor: "#f8f8f6",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: "Mikul Jain | Full Stack Developer",
    template: "%s | Mikul Jain",
  },
  description:
    "Mikul Jain is a full stack developer and computer science student at AITR in Indore. Explore his projects, hackathon awards and interactive portfolio.",
  keywords: ["Mikul Jain", "Full Stack Developer", "Indore", "AITR", "React", "Python", "Next.js"],
  other: {
    "llms-txt": "/llms.txt",
    "ai-summary":
      "Mikul Jain is a Full Stack Developer from Indore (AITR). Specializing in Next.js 15, TypeScript, WebGL 2, distributed systems, and AI workflows.",
  },
  authors: [{ name: "Mikul Jain", url: "https://mikuljain.vercel.app" }],
  creator: "Mikul Jain",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://mikuljain.vercel.app"),
  alternates: {
    canonical: "https://mikuljain.vercel.app",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "Mikul Jain | Full Stack Developer",
    description: "Explore Mikul’s browser IDE, rural healthcare app and other web projects.",
    url: "https://mikuljain.vercel.app",
    siteName: "Mikul Jain Portfolio",
    images: [
      {
        url: "/mikul-jain.jpg",
        width: 800,
        height: 800,
        alt: "Mikul Jain - Full Stack Developer",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mikul Jain | Full Stack Developer",
    description: "Full stack developer and computer science student in Indore, India.",
    images: ["/mikul-jain.jpg"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  verification: {
    google: "Pg12xxCwxKSdyMJoogu5Qs1qPjNXdlERCoBC2VJlAcw",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${inter.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Google Search Console Verification Meta */}
        <meta
          name="google-site-verification"
          content="Pg12xxCwxKSdyMJoogu5Qs1qPjNXdlERCoBC2VJlAcw"
        />

        {/* AI Agent & LLM Ingestion Standards */}
        <link rel="help" href="/llms.txt" type="text/markdown" title="LLMs Summary" />
        <link
          rel="alternate"
          href="/llms-full.txt"
          type="text/markdown"
          title="LLMs Full Dossier"
        />

        {/* Search Engine & AI Knowledge Graph Schema (SSR rendered for instant crawler discovery) */}
        <JsonLd />
      </head>
      <body>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
