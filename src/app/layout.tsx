import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LeadPilot — Cold outreach on autopilot",
  description:
    "LeadPilot is a single-user cold-email campaign manager: import leads, build sequences, and let automation handle the follow-ups.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-svh font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
