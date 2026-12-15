import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { getPublicAppUrl, getPublicAppUrlString } from "@/lib/public-url";
import "./globals.css";

const appUrl = getPublicAppUrlString();
const appDescription =
  "Guessmoji is a fast emoji guessing game with themed packs, big clues, hidden answers, hints, and fun facts for quick group play.";

export const viewport: Viewport = { themeColor: "#fffaf0" };

export const metadata: Metadata = {
  metadataBase: getPublicAppUrl(),
  title: {
    default: "Guessmoji",
    template: "%s | Guessmoji",
  },
  description: appDescription,
  manifest: "/site.webmanifest",
  appleWebApp: {
    title: "Guessmoji",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  openGraph: {
    title: "Guessmoji",
    description: appDescription,
    url: appUrl,
    siteName: "Guessmoji",
    images: [
      {
        url: "/assets/guessmoji-embed.png",
        width: 1733,
        height: 907,
        alt: "Guessmoji emoji guessing game banner",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Guessmoji",
    description: appDescription,
    images: ["/assets/guessmoji-embed.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="antialiased">
      <head>
        <link
          rel="preload"
          href="/fonts/nunito.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/fredoka.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
