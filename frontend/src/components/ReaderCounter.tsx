"use client";

import React, { useState, useEffect } from "react";
import { Eye } from "lucide-react";

interface ReaderCounterProps {
  slug: string;
  initialCount?: number;
  showLivePulse?: boolean;
  compact?: boolean;
}

export default function ReaderCounter({
  slug,
  initialCount,
  compact = false,
}: ReaderCounterProps) {
  const [views, setViews] = useState<number | null>(
    typeof initialCount === "number" && initialCount > 0 ? initialCount : null
  );

  useEffect(() => {
    let isMounted = true;
    async function recordView() {
      try {
        const res = await fetch("/api/articles/views", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug }),
        });
        if (res.ok) {
          const data = await res.json();
          if (isMounted && typeof data.views === "number" && data.views > 0) {
            setViews(data.views);
          }
        }
      } catch {
        // Hide counter if real view count is unavailable
      }
    }

    recordView();
    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (views === null || views <= 0) {
    return null;
  }

  const formattedViews = views.toLocaleString("en-IN");

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#525866] dark:text-[#94A3B8]">
        <Eye className="w-3.5 h-3.5 text-[#0E7C86]" />
        <span>{formattedViews} reads</span>
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-[#0F172A] border border-[#E8E4DC] dark:border-[#1E293B] rounded-lg text-xs shadow-2xs">
      <Eye className="w-3.5 h-3.5 text-[#0E7C86]" />
      <span className="font-mono font-bold text-[#FF5A1F]">{formattedViews}</span>
      <span className="text-[#525866] dark:text-[#94A3B8]">readers</span>
    </div>
  );
}
