import { Metadata } from "next";
import { Suspense } from "react";
import { HomePageContent } from "@/components/HomePageClient";
import { getHomePageData } from "@/lib/homeData";

export const metadata: Metadata = {
  title: {
    absolute: "ZestFeedX – Latest News, Breaking News & Top Headlines",
  },
  description:
    "Get live news updates, market insights, politics, tech, explainers & top headlines from India and the world.",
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
    title: "ZestFeedX – Latest News, Breaking News & Top Headlines",
    description:
      "Get live news updates, market insights, politics, tech, explainers & top headlines from India and the world.",
    url: "https://zestfeedx.com/",
    siteName: "ZestFeedX",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://zestfeedx.com/google-news/wide-logo-light.png",
        width: 1200,
        height: 630,
        alt: "ZestFeedX — Latest News & Top Headlines",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ZestFeedX – Latest News, Breaking News & Top Headlines",
    description:
      "Get live news updates, market insights, politics, tech, explainers & top headlines from India and the world.",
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
