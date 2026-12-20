import { Metadata } from "next";
import AdvertiseContent from "./AdvertiseContent";

export const metadata: Metadata = {
  title: {
    absolute: "Advertise with ZestFeedX – Sponsored Articles & Partnerships",
  },
  description:
    "Explore sponsored article opportunities, brand partnerships, and newsletter ads on ZestFeedX to reach policy makers, founders, and executives.",
  alternates: {
    canonical: "https://zestfeedx.com/advertise/",
  },
  openGraph: {
    title: "Advertise with ZestFeedX – Sponsored Articles & Partnerships",
    description:
      "Explore sponsored article opportunities, brand partnerships, and newsletter ads on ZestFeedX to reach policy makers, founders, and executives.",
    url: "https://zestfeedx.com/advertise/",
    siteName: "ZestFeedX",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
        width: 1200,
        height: 630,
        alt: "Advertise on ZestFeedX",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Advertise with ZestFeedX – Sponsored Articles & Partnerships",
    description:
      "Explore sponsored article opportunities, brand partnerships, and newsletter ads on ZestFeedX to reach policy makers, founders, and executives.",
    images: ["https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80"],
  },
};

export default function AdvertisePage() {
  return <AdvertiseContent />;
}
