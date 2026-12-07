"use client";

import React, { useEffect, useState, useCallback } from "react";
import { RefreshCw, TrendingUp, TrendingDown, Info } from "lucide-react";

interface BullionData {
  is_live: boolean;
  source: string;
  updated_at: string;
  usdinr: number;
  gold: {
    usd_per_oz: number;
    change_percent: number;
    inr_24k_per_10g: number;
    inr_22k_per_10g: number;
  };
  silver: {
    usd_per_oz: number;
    change_percent: number;
    inr_per_1kg: number;
  };
}

export default function LiveBullionTracker() {
  const [data, setData] = useState<BullionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch("/api/bullion/live", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json?.is_live) setData(json);
      }
    } catch {
      // keep previous state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => load(false), 60000);
    return () => clearInterval(timer);
  }, [load]);

  const formatInr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  if (loading) {
    return (
      <div className="p-8 rounded-xl bg-white dark:bg-[#0F172A] border border-[#E8E4DC] dark:border-[#1E293B] text-center">
        <p className="text-sm text-[#525866] dark:text-[#94A3B8]">Loading live COMEX bullion &amp; USD/INR quotes…</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 rounded-xl bg-white dark:bg-[#0F172A] border border-[#E8E4DC] dark:border-[#1E293B] text-center space-y-3">
        <Info className="w-8 h-8 text-[#FF5A1F] mx-auto" />
        <p className="text-base text-[#525866] dark:text-[#94A3B8]">
          Live bullion quotes are temporarily unavailable. Please try refreshing shortly.
        </p>
      </div>
    );
  }

  const goldPos = data.gold.change_percent >= 0;
  const silverPos = data.silver.change_percent >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#525866] dark:text-[#94A3B8]">
          Updated{" "}
          <strong className="text-[#0B1020] dark:text-white">
            {new Date(data.updated_at).toLocaleString("en-IN", {
              timeZone: "Asia/Kolkata",
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            IST
          </strong>{" "}
          • USD/INR: <strong>₹{data.usdinr.toFixed(2)}</strong>
        </div>
        <button
          type="button"
          onClick={() => load(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E8E4DC] dark:border-[#1E293B] bg-white dark:bg-[#0F172A] text-xs font-semibold hover:border-[#FF5A1F] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-[#E8E4DC] dark:border-[#1E293B] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
              24K Gold (10g Parity)
            </span>
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-bold ${
                goldPos ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {goldPos ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              {goldPos ? "+" : ""}
              {data.gold.change_percent.toFixed(2)}%
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-[#0B1020] dark:text-white">
            {formatInr(data.gold.inr_24k_per_10g)}
          </p>
          <p className="text-xs text-[#525866] dark:text-[#94A3B8]">
            COMEX GC=F: ${data.gold.usd_per_oz.toLocaleString("en-US")}/oz
          </p>
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-[#E8E4DC] dark:border-[#1E293B] space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600 block">
            22K Gold (10g Parity)
          </span>
          <p className="font-display text-3xl font-bold text-[#0B1020] dark:text-white">
            {formatInr(data.gold.inr_22k_per_10g)}
          </p>
          <p className="text-xs text-[#525866] dark:text-[#94A3B8]">
            91.67% purity equivalent of COMEX parity
          </p>
        </div>

        <div className="p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-[#E8E4DC] dark:border-[#1E293B] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Silver (1kg Parity)
            </span>
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-bold ${
                silverPos ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {silverPos ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              {silverPos ? "+" : ""}
              {data.silver.change_percent.toFixed(2)}%
            </span>
          </div>
          <p className="font-display text-3xl font-bold text-[#0B1020] dark:text-white">
            {formatInr(data.silver.inr_per_1kg)}
          </p>
          <p className="text-xs text-[#525866] dark:text-[#94A3B8]">
            COMEX SI=F: ${data.silver.usd_per_oz.toLocaleString("en-US")}/oz
          </p>
        </div>
      </div>

      <p className="text-xs text-[#525866] dark:text-[#94A3B8] leading-relaxed">
        <strong>Methodology &amp; Source:</strong> {data.source}. INR parity is calculated live from COMEX futures and spot USD/INR before Indian customs duty, 3% GST, and local jeweller making charges.
      </p>
    </div>
  );
}
