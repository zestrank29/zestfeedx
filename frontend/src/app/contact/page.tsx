import { Metadata } from "next";
import ContactContent from "./ContactContent";

export const metadata: Metadata = {
  title: {
    absolute: "Contact ZestFeedX Newsroom & Bureau",
  },
  description:
    "Get in touch with ZestFeedX reporters, submit confidential tips, or pitch investigative stories to our New Delhi editorial desk.",
  alternates: {
    canonical: "https://zestfeedx.com/contact/",
  },
  openGraph: {
    title: "Contact ZestFeedX Newsroom & Bureau",
    description:
      "Get in touch with ZestFeedX reporters, submit confidential tips, or pitch investigative stories to our New Delhi editorial desk.",
    url: "https://zestfeedx.com/contact/",
    siteName: "ZestFeedX",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1200&q=80",
        width: 1200,
        height: 630,
        alt: "ZestFeedX Editorial Bureau",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Contact ZestFeedX Newsroom & Bureau",
    description:
      "Get in touch with ZestFeedX reporters, submit confidential tips, or pitch investigative stories to our New Delhi editorial desk.",
    images: ["https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1200&q=80"],
  },
};

export default function ContactPage() {
  return <ContactContent />;
}
