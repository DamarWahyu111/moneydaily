import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { ActionLoadingIndicator } from "@/components/action-loading-indicator";
import { FetchSessionBridge } from "@/components/session-bridge";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kas Harian",
  description: "Catat uang masuk dan uang keluar dengan mudah",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kas Harian",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0e7c7b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-cream text-navy">
        <FetchSessionBridge />
        {children}
        <ActionLoadingIndicator />
      </body>
    </html>
  );
}
