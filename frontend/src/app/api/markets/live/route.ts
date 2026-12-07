import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface MarketQuote {
  symbol: string;
  name: string;
  value: string;
  change: string;
  is_positive: boolean;
  source: string;
}

let cachedTickers: MarketQuote[] | null = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 15 * 1000;

async function fetchQuote(symbol: string): Promise<{ price: number; changePercent: number } | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
      next: { revalidate: 15 },
    });

    if (!res.ok) return null;
    const data = await res.json();
    const meta = data?.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;

    return {
      price: meta.regularMarketPrice,
      changePercent: meta.regularMarketChangePercent || 0,
    };
  } catch {
    return null;
  }
}

export async function GET() {
  const now = Date.now();

  if (cachedTickers && cachedTickers.length > 0 && now - lastFetchTime < CACHE_TTL_MS) {
    return NextResponse.json({
      updated_at: new Date(lastFetchTime).toISOString(),
      source: "Yahoo Finance",
      is_live: true,
      tickers: cachedTickers,
    });
  }

  try {
    const [sensex, nifty, usdinr] = await Promise.all([
      fetchQuote("^BSESN"),
      fetchQuote("^NSEI"),
      fetchQuote("INR=X"),
    ]);

    const tickers: MarketQuote[] = [];

    if (sensex) {
      const isPos = sensex.changePercent >= 0;
      tickers.push({
        symbol: "SENSEX",
        name: "SENSEX",
        value: sensex.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        change: `${isPos ? "+" : ""}${sensex.changePercent.toFixed(2)}%`,
        is_positive: isPos,
        source: "Yahoo Finance",
      });
    }

    if (nifty) {
      const isPos = nifty.changePercent >= 0;
      tickers.push({
        symbol: "NIFTY",
        name: "NIFTY 50",
        value: nifty.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
        change: `${isPos ? "+" : ""}${nifty.changePercent.toFixed(2)}%`,
        is_positive: isPos,
        source: "Yahoo Finance",
      });
    }

    if (usdinr) {
      const isPos = usdinr.changePercent >= 0;
      tickers.push({
        symbol: "USDINR",
        name: "USD/INR",
        value: `₹${usdinr.price.toFixed(2)}`,
        change: `${isPos ? "+" : ""}${usdinr.changePercent.toFixed(2)}%`,
        is_positive: isPos,
        source: "Yahoo Finance",
      });
    }

    if (tickers.length === 0) {
      return NextResponse.json({
        updated_at: new Date().toISOString(),
        source: null,
        is_live: false,
        tickers: [],
      });
    }

    cachedTickers = tickers;
    lastFetchTime = now;

    return NextResponse.json({
      updated_at: new Date(now).toISOString(),
      source: "Yahoo Finance",
      is_live: true,
      tickers,
    });
  } catch {
    return NextResponse.json({
      updated_at: new Date().toISOString(),
      source: null,
      is_live: false,
      tickers: [],
    });
  }
}
