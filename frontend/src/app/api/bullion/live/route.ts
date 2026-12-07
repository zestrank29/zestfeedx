import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const TROY_OZ_TO_GRAMS = 31.1034768;

interface YahooMeta {
  price: number;
  prevClose: number;
  changePercent: number;
  marketTime: number;
}

async function fetchYahooQuote(symbol: string): Promise<YahooMeta | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=2d`;
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;

    const price = meta.regularMarketPrice;
    const prevClose = typeof meta.chartPreviousClose === "number" ? meta.chartPreviousClose : price;
    const changePercent =
      typeof meta.regularMarketChangePercent === "number"
        ? meta.regularMarketChangePercent
        : prevClose > 0
          ? ((price - prevClose) / prevClose) * 100
          : 0;

    return {
      price,
      prevClose,
      changePercent,
      marketTime: typeof meta.regularMarketTime === "number" ? meta.regularMarketTime * 1000 : Date.now(),
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const [gold, silver, usdinr] = await Promise.all([
    fetchYahooQuote("GC=F"),
    fetchYahooQuote("SI=F"),
    fetchYahooQuote("INR=X"),
  ]);

  if (!gold || !silver || !usdinr) {
    return NextResponse.json(
      {
        is_live: false,
        source: "Yahoo Finance",
        updated_at: new Date().toISOString(),
        error: "Live bullion quote temporarily unavailable",
      },
      { status: 503 }
    );
  }

  const gold24kPer10gInr = (gold.price / TROY_OZ_TO_GRAMS) * 10 * usdinr.price;
  const gold22kPer10gInr = gold24kPer10gInr * (22 / 24);
  const silverPer1kgInr = (silver.price / TROY_OZ_TO_GRAMS) * 1000 * usdinr.price;

  return NextResponse.json({
    is_live: true,
    source: "Yahoo Finance (COMEX GC=F, SI=F & USD/INR)",
    updated_at: new Date(Math.max(gold.marketTime, silver.marketTime, usdinr.marketTime)).toISOString(),
    usdinr: Number(usdinr.price.toFixed(4)),
    gold: {
      usd_per_oz: Number(gold.price.toFixed(2)),
      change_percent: Number(gold.changePercent.toFixed(2)),
      inr_24k_per_10g: Math.round(gold24kPer10gInr),
      inr_22k_per_10g: Math.round(gold22kPer10gInr),
    },
    silver: {
      usd_per_oz: Number(silver.price.toFixed(2)),
      change_percent: Number(silver.changePercent.toFixed(2)),
      inr_per_1kg: Math.round(silverPer1kgInr),
    },
  });
}
