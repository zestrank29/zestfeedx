import { Metadata } from "next";
import { Suspense } from "react";
import { HomePageContent } from "@/components/HomePageClient";
import { getHomePageData } from "@/lib/homeData";

export const metadata: Metadata = {
  title: {
    absolute: "Latest News, Breaking News, India News & Top Headlines | ZestFeedX",
  },
  description:
    "Read latest news, breaking news from India and world. Get live news updates, market insights, politics, tech, explainers & top headlines today on ZestFeedX.",
  alternates: {
    canonical: "https://zestfeedx.com/",
    languages: {
      "en-IN": "https://zestfeedx.com/",
      "hi-IN": "https://zestfeedx.com/hi/",
      "x-default": "https://zestfeedx.com/",
    },
  },
  robots: {
    index: false,
    follow: true,
  },
  openGraph: {
    title: "Latest News, Breaking News, India News & Top Headlines | ZestFeedX",
    description:
      "Read latest news, breaking news from India and world. Get live news updates, market insights, politics, tech, explainers & top headlines today on ZestFeedX.",
    url: "https://zestfeedx.com/",
    siteName: "ZestFeedX",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://zestfeedx.com/google-news/wide-logo-light.png",
        width: 1200,
        height: 630,
        alt: "ZestFeedX",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Latest News, Breaking News, India News & Top Headlines | ZestFeedX",
    description:
      "Read latest news, breaking news from India and world. Get live news updates, market insights, politics, tech, explainers & top headlines today on ZestFeedX.",
  },
};

export default function EnglishHomePage() {
  const data = getHomePageData("en");
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F4] dark:bg-[#080C16]" />}>
      <HomePageContent
        initialLanguage="en"
        initialArticles={data.initialArticles}
        initialCuratedReads={data.curatedReads}
        initialCuratedBriefs={data.curatedBriefs}
        breakingItems={data.breakingItems}
      />
    </Suspense>
  );
}
