import { Metadata } from "next";
import { Suspense } from "react";
import { HomePageContent } from "@/components/HomePageClient";
import { getHomePageData } from "@/lib/homeData";

export const metadata: Metadata = {
  title: {
    absolute: "ताजा समाचार, ब्रेकिंग न्यूज़, मुख्य समाचार | ZestFeedX हिंदी",
  },
  description:
    "जेस्टफीडएक्स (ZestFeedX) पर पढ़ें भारत और दुनिया के ताज़ा समाचार, ब्रेकिंग न्यूज़, बिज़नेस, शेयर बाज़ार, राजनीति व समसामयिक विषयों के लाइव अपडेट व गहन विश्लेषण।",
  alternates: {
    canonical: "https://zestfeedx.com/hi/",
    languages: {
      "en-IN": "https://zestfeedx.com/",
      "hi-IN": "https://zestfeedx.com/hi/",
      "x-default": "https://zestfeedx.com/",
    },
  },
  openGraph: {
    title: "ताजा समाचार, ब्रेकिंग न्यूज़, मुख्य समाचार | ZestFeedX हिंदी",
    description: "जेस्टफीडएक्स (ZestFeedX) पर पढ़ें भारत और दुनिया के ताज़ा समाचार, ब्रेकिंग न्यूज़, बिज़नेस व राजनीति के लाइव अपडेट।",
    url: "https://zestfeedx.com/hi/",
    siteName: "ZestFeedX",
    type: "website",
    locale: "hi_IN",
    images: [
      {
        url: "https://zestfeedx.com/google-news/wide-logo-light.png",
        width: 1200,
        height: 630,
        alt: "ZestFeedX हिंदी",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ताजा समाचार, ब्रेकिंग न्यूज़, मुख्य समाचार | ZestFeedX हिंदी",
    description: "जेस्टफीडएक्स (ZestFeedX) पर पढ़ें भारत और दुनिया के ताज़ा समाचार, ब्रेकिंग न्यूज़, बिज़नेस व राजनीति के लाइव अपडेट।",
  },
};

export default function HindiHomePage() {
  const data = getHomePageData("hi");
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F4] dark:bg-[#080C16]" />}>
      <HomePageContent
        initialLanguage="hi"
        initialArticles={data.initialArticles}
        initialCuratedReads={data.curatedReads}
        initialCuratedBriefs={data.curatedBriefs}
        breakingItems={data.breakingItems}
      />
    </Suspense>
  );
}
