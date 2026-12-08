import { Metadata } from "next";
import { Suspense } from "react";
import { HomePageContent } from "@/components/HomePageClient";
import { getHomePageData } from "@/lib/homeData";

export const metadata: Metadata = {
  title: {
    absolute: "Latest News, Breaking News & India Headlines | ZestFeedX",
  },
  description:
    "Read latest news, breaking news from India and world. Get live updates, market insights, politics, tech, cricket and top headlines today on ZestFeedX.",
  alternates: {
    canonical: "https://zestfeedx.com/",
    languages: {
      "en-IN": "https://zestfeedx.com/",
      "hi-IN": "https://zestfeedx.com/hi/",
      "x-default": "https://zestfeedx.com/",
    },
  },
  openGraph: {
    title: "Latest News, Breaking News & India Headlines | ZestFeedX",
    description:
      "Read latest news, breaking news from India and world. Get live updates, market insights, politics, tech, cricket and top headlines today on ZestFeedX.",
    url: "https://zestfeedx.com/",
    siteName: "ZestFeedX",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://zestfeedx.com/google-news/wide-logo-light.png",
        width: 1200,
        height: 630,
        alt: "ZestFeedX — India & World News",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Latest News, Breaking News & India Headlines | ZestFeedX",
    description:
      "Read latest news, breaking news from India and world. Get live updates, market insights, politics, tech, cricket and top headlines today on ZestFeedX.",
    images: ["https://zestfeedx.com/google-news/wide-logo-light.png"],
  },
};

export default function HomePage() {
  const data = getHomePageData("en");
  const lead = data.initialArticles[0];
  const homeSchema = lead
    ? {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": "https://zestfeedx.com/#webpage",
        url: "https://zestfeedx.com/",
        name: "Latest News, Breaking News & India Headlines | ZestFeedX",
        datePublished: lead.published_at,
        dateModified: lead.updated_at || lead.published_at,
        author: {
          "@type": "Person",
          name: lead.author.name,
          url: `https://zestfeedx.com/author/${lead.author.slug}/`,
        },
        publisher: { "@id": "https://zestfeedx.com/#organization" },
        mainEntity: {
          "@type": "NewsArticle",
          headline: lead.title,
          url: `https://zestfeedx.com/article/${lead.slug}/`,
          datePublished: lead.published_at,
          dateModified: lead.updated_at || lead.published_at,
          author: {
            "@type": "Person",
            name: lead.author.name,
            url: `https://zestfeedx.com/author/${lead.author.slug}/`,
          },
          publisher: { "@id": "https://zestfeedx.com/#organization" },
        },
      }
    : null;

  return (
    <>
      {homeSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema) }}
        />
      )}
      <Suspense fallback={<div className="min-h-screen bg-[#FAF8F4] dark:bg-[#080C16]" />}>
        <HomePageContent
          initialLanguage="en"
          initialArticles={data.initialArticles}
          initialCuratedReads={data.curatedReads}
          initialCuratedBriefs={data.curatedBriefs}
          breakingItems={data.breakingItems}
        />
      </Suspense>
    </>
  );
}
