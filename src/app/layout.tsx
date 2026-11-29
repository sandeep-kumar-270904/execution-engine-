import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { BRAND_CONFIG } from "@/config/brand";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { AnchorProvider } from "@/services/state/AnchorProvider";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
  description: BRAND_CONFIG.promise,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#F5F7FA",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen bg-[#F5F7FA] text-[#18283F] antialiased">
        <QueryProvider>
          <AnchorProvider>
            <AppShell>{children}</AppShell>
          </AnchorProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
