import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Wind } from "lucide-react";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: {
    absolute: "Delhi NCR AQI Monitor | ZestFeedX",
  },
  description:
    "Delhi NCR Air Quality Index status and health coverage on ZestFeedX.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DelhiAqiPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] dark:bg-[#080C16] text-[#0B1020] dark:text-[#F1F5F9] transition-colors">
      <div className="border-b border-[#E8E4DC] dark:border-[#1E293B] py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link href="/" className="inline-block">
            <span className="font-display text-2xl font-bold tracking-tight text-[#0B1020] dark:text-[#F1F5F9]">
              ZestFeed<span className="text-[#FF5A1F] italic font-serif">X</span>
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-[#525866] dark:text-[#94A3B8] hover:text-[#FF5A1F] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Front Page</span>
          </Link>
        </div>
      </div>

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="p-8 rounded-xl bg-white dark:bg-[#0F172A] border border-[#E8E4DC] dark:border-[#1E293B] text-center space-y-4">
          <Wind className="w-10 h-10 text-[#0E7C86] mx-auto" />
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Delhi NCR Air Quality Monitor
          </h1>
          <p className="text-base text-[#525866] dark:text-[#94A3B8]">
            Live CPCB station telemetry unavailable. Check official CPCB Sameer app / CAQM bulletins or read our verified health reporting.
          </p>
          <div className="pt-2">
            <Link
              href="/category/health/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0E7C86] text-white text-sm font-bold"
            >
              Browse Health &amp; AQI News
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
