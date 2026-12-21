import type { Metadata } from "next";
import { headers } from "next/headers";
import { Fraunces, Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

import CookieConsentBanner from "@/components/CookieConsentBanner";
import GlobalHeader from "@/components/GlobalHeader";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import WebMcpProvider from "@/components/WebMcpProvider";

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-fraunces",
});

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const notoHindi = Noto_Sans_Devanagari({
  weight: ["400", "500", "600", "700"],
  subsets: ["devanagari"],
  display: "swap",
  variable: "--font-noto-hindi",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://zestfeedx.com"),
  title: {
    default: "ZestFeedX – Latest Indian News & Breaking Headlines",
    template: "%s | ZestFeedX",
  },
  description:
    "Read the freshest Indian news, breaking headlines, market updates, politics & tech stories on ZestFeedX. Stay informed, stay ahead.",
  authors: [{ name: "ZestFeedX Editorial Desk", url: "https://zestfeedx.com/about/" }],
  creator: "ZestFeedX Editorial Desk",
  publisher: "ZestFeedX",
  alternates: {
    languages: {
      "en-IN": "https://zestfeedx.com/",
      "hi-IN": "https://zestfeedx.com/hi/",
      "x-default": "https://zestfeedx.com/",
    },
  },
  openGraph: {
    title: "ZestFeedX – Latest Indian News & Breaking Headlines",
    description:
      "Read the freshest Indian news, breaking headlines, market updates, politics & tech stories on ZestFeedX. Stay informed, stay ahead.",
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
    title: "ZestFeedX – Latest Indian News & Breaking Headlines",
    description:
      "Read the freshest Indian news, breaking headlines, market updates, politics & tech stories on ZestFeedX. Stay informed, stay ahead.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
    ? {
      verification: {
        ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
          ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
          : {}),
        ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
          ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
          : {}),
      },
    }
    : {}),
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hdrs = await headers();
  const htmlLang = hdrs.get("x-zest-lang") === "hi" ? "hi" : "en";
  const globalOrganizationSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://zestfeedx.com/#organization",
        name: "ZestFeedX",
        url: "https://zestfeedx.com/",
        description:
          "Independent bilingual (English & Hindi) digital newsroom covering Indian policy, markets, technology, health, cricket, and global affairs.",
        logo: {
          "@type": "ImageObject",
          url: "https://zestfeedx.com/google-news/square-logo-512.png",
          width: 512,
          height: 512,
        },
        email: "news@zestfeedx.com",
        foundingDate: "2024",
        address: {
          "@type": "PostalAddress",
          addressLocality: "New Delhi",
          addressCountry: "IN",
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "editorial",
          email: "news@zestfeedx.com",
          url: "https://zestfeedx.com/contact/",
        },
        sameAs: [
          "https://twitter.com/zestfeedx",
          "https://www.instagram.com/zestfeedx",
          "https://www.linkedin.com/company/zestfeedx",
        ],
        publishingPrinciples: "https://zestfeedx.com/editorial-policy/",
        correctionsPolicy: "https://zestfeedx.com/corrections/",
        ethicsPolicy: "https://zestfeedx.com/editorial-policy/#ethics",
        diversityPolicy: "https://zestfeedx.com/editorial-policy/#diversity",
      },
      {
        "@type": "WebSite",
        "@id": "https://zestfeedx.com/#website",
        url: "https://zestfeedx.com/",
        name: "ZestFeedX",
        publisher: { "@id": "https://zestfeedx.com/#organization" },
        inLanguage: ["en-IN", "hi-IN"],
      },
    ],
  };

  const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "ca-pub-1815409654667822";

  return (
    <html
      lang={htmlLang}
      suppressHydrationWarning
      className={`${fraunces.variable} ${inter.variable} ${notoHindi.variable}`}
    >
      <head>
        {adsenseClientId && (
          <>
            <script
              async
              src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}`}
              crossOrigin="anonymous"
            />
            <meta name="google-adsense-account" content={adsenseClientId} />
          </>
        )}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('zest_theme');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (saved === 'dark' || (!saved && prefersDark)) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(globalOrganizationSchema),
          }}
        />
      </head>
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)] antialiased selection:bg-[#FF5A1F] selection:text-white">
        <GoogleAnalytics />
        <WebMcpProvider />
        <GlobalHeader />
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
