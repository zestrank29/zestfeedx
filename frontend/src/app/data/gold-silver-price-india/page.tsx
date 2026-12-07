import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Footer from "@/components/Footer";
import LiveBullionTracker from "@/components/LiveBullionTracker";

export const metadata: Metadata = {
  title: {
    absolute: "Live Gold & Silver Parity Rates (India) | ZestFeedX",
  },
  description:
    "Live COMEX gold and silver prices converted to INR using real-time USD/INR exchange rates.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function GoldSilverPricePage() {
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

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Gold &amp; Silver Rates (Live International Parity)
          </h1>
          <p className="text-base text-[#525866] dark:text-[#94A3B8]">
            Real-time COMEX Gold &amp; Silver quotes converted to INR at the live USD/INR exchange rate.
          </p>
        </div>

        <LiveBullionTracker />

        <div className="pt-2">
          <Link
            href="/category/markets/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1020] dark:bg-white text-white dark:text-[#0B1020] text-sm font-bold"
          >
            Browse Markets News
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
