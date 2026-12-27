import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar/navbar";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  // globals.css maps --font-sans from this variable; it must be named
  // --font-sans (not --font-geist-sans) for Geist to actually apply.
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GrandFeast — Catering & Events",
  description:
    "GrandFeast catering for weddings, corporate events, and gatherings — composed menus, full-service staff, and hospitality that travels.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Navbar />
        <Toaster position="top-center" richColors closeButton />
        {/* Offset for the fixed floating navbar (bar + top gap + breathing room). */}
        <div className="flex flex-1 flex-col pt-[5.75rem] sm:pt-24">
          {children}
        </div>
      </body>
    </html>
  );
}
