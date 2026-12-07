export interface Author {
  id: string;
  name: string;
  slug: string;
  role: string;
  bio: string;
  avatar: string;
  twitter?: string;
  email?: string;
}

export interface OriginalArticle {
  id: string;
  slug: string;
  title: string;
  title_hi?: string;
  deck: string;
  deck_hi?: string;
  category: "markets" | "tech" | "india" | "world" | "sports" | "entertainment" | "health" | "explainers";
  author: Author;
  published_at: string;
  reading_time_mins: number;
  word_count: number;
  hero_image: string;
  hero_image_caption: string;
  hero_image_credit: string;
  key_takeaways: string[];
  content_markdown: string;
  why_it_matters: string;
  citations: Array<{ label: string; url: string; publisher: string }>;
  is_lead_story?: boolean;
  is_secondary_story?: boolean;
  is_trending?: boolean;
  tags: string[];
  language?: "en" | "hi";
  topic?: string;
  medical_reviewed?: boolean;
  medical_reviewer_name?: string;
  medical_reviewer_credentials?: string;
  updated_at?: string;
  why_it_matters_today?: string;
  who_is_affected?: string;
  what_readers_are_searching_for?: string;
  primary_source?: string;
  image_license?: string;
  image_photographer?: string;
  event_date?: string;
  event_date_formatted?: string;
  event_type?: string;
  event_region?: string;
  is_preview?: boolean;
  is_live_cricket?: boolean;
  match_id?: string;
  live_score?: string;
  match_status?: string;
  score_verified_at?: string;
  detected_at?: string;
  verified_at?: string;
  approved_at?: string;
}

export interface CuratedBrief {
  id: string;
  title: string;
  title_hi?: string;
  summary: string;
  source_name: string;
  source_url: string;
  published_at: string;
  category: "markets" | "tech" | "india" | "world" | "sports" | "entertainment" | "health" | "cricket" | "festivals";
  language?: "en" | "hi";
  topic?: string;
  medical_reviewed?: boolean;
  medical_reviewer_name?: string;
  medical_reviewer_credentials?: string;
  updated_at?: string;
  why_it_matters_today?: string;
  who_is_affected?: string;
  what_readers_are_searching_for?: string;
  primary_source?: string;
  image_license?: string;
  image_photographer?: string;
  event_date?: string;
  event_date_formatted?: string;
  event_type?: string;
  is_preview?: boolean;
  is_live_cricket?: boolean;
  match_id?: string;
  live_score?: string;
  match_status?: string;
  score_verified_at?: string;
}

export interface MarketTicker {
  symbol: string;
  name: string;
  value: string;
  change: string;
  is_positive: boolean;
  time_label: string;
}

export interface CityMetric {
  city: string;
  aqi: number;
  aqi_label: string;
  aqi_color: string;
  temp: string;
}

export interface ExplainerStory {
  id: string;
  title: string;
  title_hi?: string;
  summary: string;
  summary_hi?: string;
  category: string;
  slug: string;
}

export interface MorningBrief {
  edition: string;
  edition_hi?: string;
  date_label: string;
  date_label_hi?: string;
  summary: string;
  summary_hi?: string;
  editor: Author;
  bullets: Array<{
    text: string;
    text_hi?: string;
    link: string;
  }>;
}
