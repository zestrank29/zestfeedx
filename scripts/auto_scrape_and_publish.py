import os
import sys
import json
import re
import time
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta
import subprocess
import io

if sys.platform == "win32":
    try:
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
            sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS_DIR = os.path.dirname(os.path.abspath(__file__))
SEED_FILE = os.path.join(BASE_DIR, "frontend", "src", "data", "seedArticles.ts")
QUEUE_FILE = os.path.join(BASE_DIR, "frontend", "src", "data", "publishing_queue.json")
STATUS_FILE = os.path.join(BASE_DIR, "frontend", "src", "data", "publishing_status.json")
LOCK_FILE = os.path.join(BASE_DIR, ".publishing.lock")

# IST Timezone Helper (UTC+05:30)
IST_OFFSET = timedelta(hours=5, minutes=30)
IST_TZ = timezone(IST_OFFSET, name="IST")

def now_ist():
    return datetime.now(IST_TZ)

def now_utc():
    return datetime.now(timezone.utc)

def format_ist(dt=None):
    if dt is None:
        dt = now_ist()
    elif dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc).astimezone(IST_TZ)
    return dt.strftime("%Y-%m-%d %H:%M:%S IST")

# Lock Management with 15-minute Stale Clearing
def acquire_lock():
    if os.path.exists(LOCK_FILE):
        try:
            mtime = os.path.getmtime(LOCK_FILE)
            age_secs = time.time() - mtime
            if age_secs < 900: # 15 minutes
                print(f"[Lock] Active publishing job in progress (lock age: {int(age_secs)}s). Exiting cleanly.")
                return False
            else:
                print(f"[Lock] Found stale lock ({int(age_secs)}s old). Removing and acquiring new lock.")
                os.remove(LOCK_FILE)
        except Exception as e:
            print(f"[Lock] Error inspecting existing lock: {e}")
    try:
        with open(LOCK_FILE, "w", encoding="utf-8") as f:
            f.write(f"PID: {os.getpid()}\nStarted: {format_ist()}\n")
        return True
    except Exception as e:
        print(f"[Lock] Failed to create lock file: {e}")
        return False

def release_lock():
    try:
        if os.path.exists(LOCK_FILE):
            os.remove(LOCK_FILE)
    except Exception as e:
        print(f"[Lock] Warning: could not remove lock file: {e}")

# High-resolution image helper
def to_hd_image(img_url):
    if not img_url:
        return ""
    u = img_url.strip()
    if "ndtvimg.com" in u:
        u = re.sub(r'width=\d+', 'width=1600', u)
        u = re.sub(r'height=\d+', 'height=900', u)
        u = re.sub(r'\d+x\d+', '1600x900', u)
    elif "bbci.co.uk" in u:
        u = re.sub(r'/news/\d+/', '/news/1200/', u)
    elif "abplive.com" in u:
        u = re.sub(r'imwidth=\d+', 'imwidth=1200', u)
    elif "images.unsplash.com" in u:
        base = u.split('?')[0]
        sig_match = re.search(r'[?&]sig=([^&]+)', u)
        sig_param = f"&sig={sig_match.group(1)}" if sig_match else ""
        u = f"{base}?auto=format&fit=crop&w=1600&q=85{sig_param}"
    elif "akm-img-a-in.tosshub.com" in u or "aajtak" in u:
        u = re.sub(r'-\d+x\d+\.(png|jpg|jpeg|webp)', r'.\1', u, flags=re.I)
    elif "d3lzcn6mbbadaf.cloudfront.net" in u or "aninews" in u:
        u = re.sub(r'__sized__/', '', u)
        u = re.sub(r'-thumbnail-\d+x\d+.*?\.(png|jpg|jpeg|webp)', r'.\1', u, flags=re.I)
        u = re.sub(r'-thumbnail-\d+x\d+', '', u)
    return u

# Curated High-Definition Unsplash Pool (>=1600px wide, Rights-cleared for editorial web use)
CATEGORY_HD_IMAGES = {
    "health": [
        {"url": "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License", "topic": "public-health"},
        {"url": "https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License", "topic": "heart-health"},
        {"url": "https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9", "photographer": "Ella Olsson / Unsplash", "license": "Unsplash License", "topic": "nutrition"},
        {"url": "https://images.unsplash.com/photo-1505751172876-fa1923c5c528", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License", "topic": "diabetes"},
        {"url": "https://images.unsplash.com/photo-1530497610245-94d3c16cda28", "photographer": "Ani Kolleshi / Unsplash", "license": "Unsplash License", "topic": "air-pollution"},
        {"url": "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License", "topic": "seasonal-illnesses"},
        {"url": "https://images.unsplash.com/photo-1527613426441-4da17471b66d", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License", "topic": "womens-health"},
        {"url": "https://images.unsplash.com/photo-1516549655169-df83a0774514", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License", "topic": "mental-health"}
    ],
    "politics": [
        {"url": "https://images.unsplash.com/photo-1541872703-74c5e44368f9", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1589829545856-d10d557cf95f", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1532375810709-75b1da00537c", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"}
    ],
    "markets": [
        {"url": "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"}
    ],
    "tech": [
        {"url": "https://images.unsplash.com/photo-1518770660439-4636190af475", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1677442136019-21780ecad995", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1550751827-4bd374c3f58b", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"}
    ],
    "world": [
        {"url": "https://images.unsplash.com/photo-1451187580459-43490279c0fa", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1526470608268-f674ce90ebd4", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"}
    ],
    "sports": [
        {"url": "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"},
        {"url": "https://images.unsplash.com/photo-1461896836934-ffe607ba8211", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"}
    ],
    "entertainment": [
        {"url": "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"}
    ],
    "ramayana": [
        {"url": "https://images.unsplash.com/photo-1582510003544-4d00b7f74220", "photographer": "Unsplash Stock Illustration", "license": "Unsplash License"}
    ]
}

# Strictly separated English and Hindi feeds per category so languages never mix
FEEDS = {
    "health": {
        "en": [
            "https://news.google.com/rss/headlines/section/topic/HEALTH?hl=en-IN&gl=IN&ceid=IN:en",
            "https://news.google.com/rss/search?q=WHO+OR+ICMR+health+alert+breakthrough+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://feeds.bbci.co.uk/news/health/rss.xml",
            "https://aninews.in/rss/feed/category/health.xml",
        ],
        "hi": [
            "https://news.google.com/rss/headlines/section/topic/HEALTH?hl=hi&gl=IN&ceid=IN:hi",
        ],
    },
    "politics": {
        "en": [
            "https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en",
            "https://news.google.com/rss/headlines/section/topic/NATION?hl=en-IN&gl=IN&ceid=IN:en",
            "https://timesofindia.indiatimes.com/rssfeedstopstories.cms",
            "https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml",
            "https://aninews.in/rss/feed/category/national.xml",
        ],
        "hi": [
            "https://news.google.com/rss?hl=hi&gl=IN&ceid=IN:hi",
            "https://news.google.com/rss/headlines/section/topic/NATION?hl=hi&gl=IN&ceid=IN:hi",
            "https://www.bhaskar.com/rss-v1--category-1061.xml",
        ],
    },
    "markets": {
        "en": [
            "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.moneycontrol.com/rss/latestnews.xml",
            "https://www.livemint.com/rss/markets",
            "https://feeds.bbci.co.uk/news/business/rss.xml",
        ],
        "hi": [
            "https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=hi&gl=IN&ceid=IN:hi",
        ],
    },
    "tech": {
        "en": [
            "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en",
            "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-IN&gl=IN&ceid=IN:en",
            "https://techcrunch.com/feed/",
            "https://www.theverge.com/rss/index.xml",
            "https://feeds.bbci.co.uk/news/technology/rss.xml",
        ],
        "hi": [
            "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=hi&gl=IN&ceid=IN:hi",
        ],
    },
    "world": {
        "en": [
            "https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en",
            "https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-IN&gl=IN&ceid=IN:en",
            "https://feeds.bbci.co.uk/news/world/rss.xml",
            "https://www.aljazeera.com/xml/rss/all.xml",
        ],
        "hi": [
            "https://news.google.com/rss/headlines/section/topic/WORLD?hl=hi&gl=IN&ceid=IN:hi",
            "https://feeds.bbci.co.uk/hindi/rss.xml",
        ],
    },
    "cricket": {
        "en": [
            "https://www.espncricinfo.com/rss/content/story/feeds/0.xml",
            "https://news.google.com/rss/search?q=India+cricket+OR+IPL+OR+ICC+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
        ],
        "hi": [
            "https://news.google.com/rss/search?q=%E0%A4%95%E0%A5%8D%E0%A4%B0%E0%A4%BF%E0%A4%95%E0%A5%87%E0%A4%9F+OR+IPL+when:2d&hl=hi&gl=IN&ceid=IN:hi",
        ],
    },
    "sports": {
        "en": [
            "https://news.google.com/rss/headlines/section/topic/SPORTS?hl=en-IN&gl=IN&ceid=IN:en",
            "https://feeds.bbci.co.uk/sport/rss.xml",
        ],
        "hi": [
            "https://news.google.com/rss/headlines/section/topic/SPORTS?hl=hi&gl=IN&ceid=IN:hi",
        ],
    },
    "entertainment": {
        "en": [
            "https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=en-IN&gl=IN&ceid=IN:en",
            "https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=en-US&gl=US&ceid=US:en",
        ],
        "hi": [
            "https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=hi&gl=IN&ceid=IN:hi",
        ],
    },
    "festivals": {
        "en": [
            "https://news.google.com/rss/search?q=India+festival+OR+Ramayana+OR+culture+when:5d&hl=en-IN&gl=IN&ceid=IN:en",
        ],
        "hi": [
            "https://news.google.com/rss/search?q=%E0%A4%A4%E0%A5%8D%E0%A4%AF%E0%A5%8B%E0%A4%B9%E0%A4%BE%E0%A4%B0+OR+%E0%A4%B0%E0%A4%BE%E0%A4%AE%E0%A4%BE%E0%A4%AF%E0%A4%A3+when:5d&hl=hi&gl=IN&ceid=IN:hi",
        ],
    },
}

FEED_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
}

ARTICLE_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9,hi;q=0.8',
}

try:
    from googlenewsdecoder import gnewsdecoder
except ImportError:
    gnewsdecoder = None

try:
    from bs4 import BeautifulSoup
except ImportError:
    BeautifulSoup = None

if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)
try:
    from gemini_drafter import gemini_drafter
except Exception:
    gemini_drafter = None

def clean_html(text):
    if not text:
        return ""
    clean = text.replace("\u2028", " ").replace("\u2029", " ")
    clean = re.sub(r'<[^>]+>', ' ', clean)
    clean = re.sub(r'&[a-zA-Z0-9#]+;', ' ', clean)
    clean = re.sub(r'\s+', ' ', clean)
    return clean.strip()

# Collision-Proof Slug Generation
_DEVANAGARI_MAP = {
    "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri",
    "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "अं": "am", "अः": "ah",
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n",
    "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
    "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
    "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh", "ष": "sh", "स": "s", "ह": "h",
    "क्ष": "ksh", "त्र": "tr", "ज्ञ": "gy",
    "ा": "a", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri",
    "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ं": "n", "ः": "h", "ँ": "n", "्": "",
    "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
}

def _transliterate_devanagari(text):
    out = []
    for ch in text:
        out.append(_DEVANAGARI_MAP.get(ch, ch))
    return "".join(out)

def make_slug(title, category="news", art_id=0):
    latin = _transliterate_devanagari(title)
    clean = re.sub(r'[^a-zA-Z0-9\s-]', '', latin).strip().lower()
    clean = re.sub(r'[-\s]+', '-', clean).strip('-')
    
    # Fallback only if transliterated slug is still too short or starts with wire brand
    if len(clean) < 8 or clean.startswith(("dainik-", "jagran", "aajtak", "india-tv", "news18", "bbc", "hindustan")):
        h = int(hashlib.sha1(title.encode("utf-8")).hexdigest()[:6], 16) % 100000
        clean = f"{category}-report-{h}-{art_id}"
    
    slug = f"{clean[:70].strip('-')}-2026"
    return slug

def detect_health_topic(title, desc):
    text = f"{title} {desc}".lower()
    if any(k in text for k in ["aqi", "air pollution", "smog", "pollution", "cpcb", "air quality", "pm2.5"]):
        return "air-pollution"
    elif any(k in text for k in ["dengue", "malaria", "chikungunya", "viral", "influenza", "fever", "seasonal"]):
        return "seasonal-illnesses"
    elif any(k in text for k in ["diabetes", "insulin", "blood sugar", "metabolic"]):
        return "diabetes"
    elif any(k in text for k in ["heart", "cardio", "hypertension", "blood pressure", "cardiac"]):
        return "heart-health"
    elif any(k in text for k in ["mental", "depression", "anxiety", "psychiatry", "stress"]):
        return "mental-health"
    elif any(k in text for k in ["diet", "nutrition", "food", "fssai", "vitamin", "protein"]):
        return "nutrition"
    elif any(k in text for k in ["women", "maternal", "pcos", "pregnancy", "breast cancer"]):
        return "womens-health"
    else:
        return "public-health"

def needs_medical_review(category, title, desc):
    if category != "health":
        return False
    text = f"{title} {desc}".lower()
    clinical_keywords = [
        "treatment", "dosage", "dosage", "drug", "medicine", "vaccine", "clinical trial",
        "symptoms", "therapy", "surgery", "diagnosis", "cure", "prescribe", "icmr study"
    ]
    return any(k in text for k in clinical_keywords)

def decode_source_url(url):
    if not url or "news.google.com" not in url:
        return url
    if gnewsdecoder is not None:
        try:
            res = gnewsdecoder(url, interval=0.5)
            if isinstance(res, dict) and (res.get("success") or res.get("status")) and res.get("decoded_url"):
                return res["decoded_url"]
        except Exception:
            pass
    return url

NOISE_PHRASES = (
    "इमेज स्रोत", "image caption", "copyright", "all rights reserved",
    "subscribe", "also read", "read more:", "advertisement", "cookie",
    "follow us on", "download app", "click here", "sign up"
)

def extract_source_content_and_image(url):
    """Fetch original og:image and full article paragraphs from the decoded source URL."""
    if not url or "news.google.com" in url or "zestfeedx.com" in url:
        return "", []
    bad_patterns = ("google-news", "googleusercontent.com/s2", "gstatic.com", "favicon", "default-image", "placeholder", "/logo", "site-logo", "1x1", "pixel.gif")
    img_url = ""
    paragraphs = []
    try:
        req = urllib.request.Request(url, headers=ARTICLE_HEADERS)
        with urllib.request.urlopen(req, timeout=15) as resp:
            html = resp.read(4000000).decode("utf-8", errors="ignore")
            if BeautifulSoup is not None:
                soup = BeautifulSoup(html, "html.parser")
                og = (
                    soup.find("meta", property="og:image")
                    or soup.find("meta", attrs={"name": "twitter:image"})
                    or soup.find("meta", attrs={"property": "twitter:image"})
                )
                if og and og.get("content"):
                    cand = og["content"].strip().replace("&amp;", "&")
                    if cand.startswith("//"):
                        cand = "https:" + cand
                    if cand.startswith("http") and not any(b in cand.lower() for b in bad_patterns):
                        img_url = to_hd_image(cand)

                # 1. Check JSON-LD NewsArticle articleBody first (works on JS-rendered sites like healthandme, TOI, etc.)
                import json as _json
                for sc in soup.find_all("script", type="application/ld+json"):
                    try:
                        raw_j = _json.loads(sc.string or "")
                        nodes = raw_j if isinstance(raw_j, list) else raw_j.get("@graph", [raw_j]) if isinstance(raw_j, dict) else []
                        for nd in nodes:
                            if isinstance(nd, dict) and isinstance(nd.get("articleBody"), str) and len(nd["articleBody"].strip()) >= 400:
                                body_str = nd["articleBody"].strip().replace("\u2028", " ").replace("\u2029", " ")
                                # Split into readable paragraphs
                                sents = re.split(r'(?<=[.!?।])\s+', body_str)
                                chunk_p = []
                                for s in sents:
                                    chunk_p.append(s)
                                    if len(" ".join(chunk_p)) >= 280:
                                        paragraphs.append(" ".join(chunk_p))
                                        chunk_p = []
                                if chunk_p:
                                    paragraphs.append(" ".join(chunk_p))
                                break
                    except Exception:
                        pass
                    if len(paragraphs) >= 3:
                        break

                if len(paragraphs) < 3:
                    for tag in soup(["script", "style", "nav", "footer", "aside"]):
                        tag.decompose()

                def extract_from(node):
                    out = []
                    seen_p = set()
                    for p in node.find_all(["p", "h2", "h3"]):
                        txt = p.get_text(" ", strip=True).replace("\u2028", " ").replace("\u2029", " ")
                        if len(txt) < 35:
                            continue
                        low = txt.lower()
                        if any(np in low for np in NOISE_PHRASES):
                            continue
                        if txt in seen_p:
                            continue
                        seen_p.add(txt)
                        out.append(f"### {txt}" if p.name in ("h2", "h3") else txt)
                    return out

                if len(paragraphs) < 3:
                    for cand_node in (soup.find("article"), soup.find("main"), soup):
                        if cand_node is not None:
                            paras = extract_from(cand_node)
                            if len(paras) >= 3:
                                paragraphs = paras
                                break
            else:
                for pat in [
                    r'<meta[^>]+property=[\'"]og:image[\'"][^>]+content=[\'"]([^\'"]+)[\'"]',
                    r'<meta[^>]+content=[\'"]([^\'"]+)[\'"][^>]+property=[\'"]og:image[\'"]',
                ]:
                    og = re.search(pat, html, re.I)
                    if og:
                        cand = og.group(1).strip().replace("&amp;", "&")
                        if cand.startswith("//"):
                            cand = "https:" + cand
                        if cand.startswith("http") and not any(b in cand.lower() for b in bad_patterns):
                            img_url = to_hd_image(cand)
                            break
    except Exception:
        pass
    return img_url, paragraphs[:30]

def _compress_local_image(out_path):
    try:
        from PIL import Image as _PILImage
        if os.path.getsize(out_path) > 150_000:
            with _PILImage.open(out_path) as im:
                if im.width > 1200:
                    ratio = 1200 / float(im.width)
                    im = im.resize((1200, int(im.height * ratio)), _PILImage.Resampling.LANCZOS)
                ext = os.path.splitext(out_path)[1].lower()
                if ext == ".webp":
                    im.save(out_path, "WEBP", quality=78, method=4)
                elif ext == ".png":
                    im.save(out_path, "PNG", optimize=True)
                else:
                    if im.mode != "RGB":
                        im = im.convert("RGB")
                    im.save(out_path, "JPEG", quality=78, optimize=True, progressive=True)
    except Exception:
        pass

def download_source_image_local(img_url, slug):
    if not img_url or not img_url.startswith("http"):
        return ""
    images_dir = os.path.join(BASE_DIR, "frontend", "public", "images", "articles")
    os.makedirs(images_dir, exist_ok=True)
    safe_slug = re.sub(r'[^a-zA-Z0-9_-]', '', slug)[:80] or "article"
    try:
        req = urllib.request.Request(img_url, headers=ARTICLE_HEADERS)
        with urllib.request.urlopen(req, timeout=10) as resp:
            ctype = resp.headers.get("Content-Type", "").lower()
            if resp.status == 200 and "image" in ctype:
                data = resp.read(5 * 1024 * 1024)
                if len(data) >= 5000:
                    ext = ".webp" if "webp" in ctype else (".png" if "png" in ctype else ".jpg")
                    filename = f"{safe_slug}{ext}"
                    out_p = os.path.join(images_dir, filename)
                    with open(out_p, "wb") as f:
                        f.write(data)
                    _compress_local_image(out_p)
                    return f"/images/articles/{filename}"
    except Exception:
        pass
    # Curl fallback for hotlink-protected CDNs
    try:
        ext = ".png" if ".png" in img_url.lower() else (".webp" if ".webp" in img_url.lower() else ".jpg")
        filename = f"{safe_slug}{ext}"
        out_path = os.path.join(images_dir, filename)
        res = subprocess.run(
            ["curl", "-sL", "-m", "12", "-A", ARTICLE_HEADERS["User-Agent"], "-o", out_path, img_url],
            capture_output=True
        )
        if res.returncode == 0 and os.path.exists(out_path) and os.path.getsize(out_path) >= 5000:
            with open(out_path, "rb") as f:
                if not f.read(16).lstrip().startswith(b"<"):
                    _compress_local_image(out_path)
                    return f"/images/articles/{filename}"
        if os.path.exists(out_path):
            os.remove(out_path)
    except Exception:
        pass
    return ""

def get_existing_metadata():
    if not os.path.exists(SEED_FILE):
        return set(), set(), set(), 100
    with open(SEED_FILE, "r", encoding="utf-8") as f:
        content = f.read()
    slugs = set(re.findall(r'["\']?slug["\']?:\s*[`"\']([^`"\']+)[`"\']', content))
    titles = set(re.findall(r'["\']?original_title["\']?:\s*[`"\']([^`"\']+)[`"\']', content))
    images = set(re.findall(r'["\']?image_url["\']?:\s*[`"\']([^`"\']+)[`"\']', content))
    ids = [int(x) for x in re.findall(r'["\']?id["\']?:\s*(\d+)', content)]
    max_id = max(ids) if ids else 100
    return slugs, titles, images, max_id

def fetch_feed_items(url, category, error_log):
    items = []
    try:
        req = urllib.request.Request(url, headers=FEED_HEADERS)
        with urllib.request.urlopen(req, timeout=10) as resp:
            root = ET.fromstring(resp.read())
            channel = root.find('channel')
            if channel is None:
                return items
            for it in channel.findall('item'):
                title = it.find('title').text.strip() if it.find('title') is not None and it.find('title').text else ""
                link = it.find('link').text.strip() if it.find('link') is not None and it.find('link').text else ""
                desc_raw = it.find('description').text.strip() if it.find('description') is not None and it.find('description').text else ""
                desc = clean_html(desc_raw)
                pubDate = it.find('pubDate').text.strip() if it.find('pubDate') is not None and it.find('pubDate').text else ""

                img_url = ""
                enclosure = it.find('enclosure')
                if enclosure is not None and 'url' in enclosure.attrib:
                    img_url = enclosure.attrib['url']

                src = it.find('source')
                source_name = src.text.strip() if src is not None and src.text else "Official Wire"
                lower_link = link.lower()
                if "pib.gov.in" in lower_link:
                    source_name = "Press Information Bureau (PIB)"
                elif "icmr.gov.in" in lower_link or "icmr" in title.lower():
                    source_name = "Indian Council of Medical Research (ICMR)"
                elif "thehindu.com" in lower_link:
                    source_name = "The Hindu"
                elif "indianexpress.com" in lower_link:
                    source_name = "The Indian Express"
                elif "timesofindia" in lower_link:
                    source_name = "The Times of India"
                elif "aninews.in" in lower_link:
                    source_name = "ANI News"

                if title and link:
                    items.append({
                        "title": title,
                        "link": link,
                        "desc": desc,
                        "pubDate": pubDate,
                        "img": img_url,
                        "source_name": source_name,
                        "category": category
                    })
    except Exception as e:
        error_msg = f"Failed fetching feed {url}: {e}"
        print(f"[Scraper] {error_msg}")
        error_log.append({
            "timestamp": format_ist(),
            "source": url,
            "error": str(e)
        })
    return items

def write_articles_to_seed(new_articles):
    if not new_articles:
        return 0
    existing_items = []
    if os.path.exists(SEED_FILE):
        with open(SEED_FILE, "r", encoding="utf-8") as f:
            txt = f.read()
        m = re.search(r'export const SEED_ARTICLES:\s*Article\[\]\s*=\s*(\[[\s\S]*\]);?', txt)
        if m:
            try:
                existing_items = json.loads(m.group(1))
            except Exception:
                existing_items = []

    merged = (new_articles + existing_items)[:60]
    ts_content = (
        'import { Article } from "../types/news";\n\n'
        'export const SEED_ARTICLES: Article[] = '
        + json.dumps(merged, indent=2, ensure_ascii=False)
        + ';\n'
    )
    with open(SEED_FILE, "w", encoding="utf-8") as f:
        f.write(ts_content)
    return len(new_articles)


def build_full_article(item, art_id, seen_images):
    """Fetch original feature image (downloaded locally, unique per article) and full article paragraphs from the original source."""
    raw_title = item["title"]
    clean_title = re.sub(r'^[\"\']|[\"\']$', '', raw_title)
    clean_title = re.sub(r'\s*-\s*(ANI News|The Hindu|The Times of India|NDTV|BBC|Reuters|Business Standard|Rediff|News On AIR|DD News|PIB).*$', '', clean_title).strip()
    category = item["category"]
    slug = make_slug(clean_title, category, art_id)
    
    img = item.get("img", "")
    source_url = decode_source_url(item.get("link", ""))
    source_name = item.get("source_name", "Official Wire")
    topic = detect_health_topic(clean_title, item.get("desc", "")) if category == "health" else ""
    is_med_review = needs_medical_review(category, clean_title, item.get("desc", ""))

    # 1. Fetch original source image (og:image / twitter:image) AND full article paragraphs
    extracted_img, extracted_paras = extract_source_content_and_image(source_url)
    if not img and extracted_img:
        img = extracted_img
    elif extracted_img:
        img = extracted_img

    seen_bases = {u.split("?")[0] for u in seen_images}
    if not img or img.split("?")[0] in seen_bases:
        return None

    if img.startswith("http"):
        local_img = download_source_image_local(img, slug)
        if not local_img or local_img in seen_images:
            return None
        seen_images.add(img)
        img = local_img

    seen_images.add(img)
    photographer = source_name
    img_license = "Original Source Attribution"

    is_hindi = bool(re.search(r'[\u0900-\u097F]', clean_title))
    now_iso = now_utc().strftime("%Y-%m-%dT%H:%M:%SZ")
    desc_text = (item.get("desc") or "").strip()
    if not desc_text or desc_text.lower() == clean_title.lower():
        desc_text = clean_title

    body_text = "\n\n".join(extracted_paras) if extracted_paras else desc_text
    if len(extracted_paras) < 3 or len(body_text) < 400:
        return None

    lang_code = "hi" if is_hindi else "en"

    # Multi-source corroboration & Gemini Gap-Research Original Rewrite
    researched_sources = [{"title": clean_title, "source_name": source_name, "source_url": source_url, "text": body_text}]
    if gemini_drafter is not None and gemini_drafter.is_available()[0]:
        try:
            q = urllib.parse.quote(" ".join(clean_title.split()[:7]))
            search_rss = (
                f"https://news.google.com/rss/search?q={q}&hl=hi&gl=IN&ceid=IN:hi"
                if is_hindi else
                f"https://news.google.com/rss/search?q={q}&hl=en-IN&gl=IN&ceid=IN:en"
            )
            rel_items = fetch_feed_items(search_rss, category, [])
            for ri in rel_items[:5]:
                if len(researched_sources) >= 3:
                    break
                r_url = decode_source_url(ri.get("link", ""))
                if not r_url or r_url == source_url or "news.google.com" in r_url:
                    continue
                _, r_paras = extract_source_content_and_image(r_url)
                if len(r_paras) >= 3:
                    researched_sources.append({
                        "title": ri.get("title", ""),
                        "source_name": ri.get("source_name", "News Source"),
                        "source_url": r_url,
                        "text": "\n\n".join(r_paras),
                    })
        except Exception:
            pass

    ai_draft = None
    if gemini_drafter is not None and gemini_drafter.is_available()[0]:
        ai_draft = gemini_drafter.draft_gap_researched_article(clean_title, category, lang_code, researched_sources)

    sources_md_lines = "\n".join(
        f"- [{s['source_name']}]({s['source_url']})" for s in researched_sources if s.get("source_url")
    )

    if ai_draft:
        final_title = ai_draft["headline"].replace("\u2028", " ").replace("\u2029", " ").strip()
        summary_text = ai_draft.get("summary", desc_text)[:240]
        draft_body = ai_draft["body_markdown"].replace("\u2028", " ").replace("\u2029", " ").strip()
        src_heading = "स्रोत एवं संदर्भ (Sources & References)" if is_hindi else "Sources & References"
        content_markdown = f"{draft_body}\n\n---\n\n### {src_heading}\n\n{sources_md_lines}"
        word_count = max(1, len(draft_body.split()))
        read_mins = max(1, round(word_count / 200))
        why_it_matters = ai_draft.get("why_it_matters_today") or summary_text
        who_is_affected = ai_draft.get("who_is_affected") or ("संबंधित पाठक एवं नागरिक।" if is_hindi else "Readers following this beat across India.")
        readers_searching = ai_draft.get("what_readers_are_searching_for") or final_title
        tags_str = ai_draft.get("tags") or f"{category.title()}, News, India"
    else:
        final_title = clean_title
        word_count = max(1, len(body_text.split()))
        read_mins = max(1, round(word_count / 200))
        tags_str = f"{category.title()}, News, India"
        if is_hindi:
            why_it_matters = f"{category.capitalize()} श्रेणी से जुड़ी यह रिपोर्ट {source_name} के प्राथमिक समाचार बुलेटिन पर आधारित है।"
            who_is_affected = "संबंधित पाठक, नागरिक एवं नीति-निर्माता।"
            readers_searching = f"पाठक {clean_title} से जुड़ी आधिकारिक जानकारी और ताज़ा अपडेट देख रहे हैं।"
            content_markdown = f"{body_text}\n\n---\n\n**मूल स्रोत (Original Source):** [{source_name}]({source_url})"
            summary_text = (extracted_paras[0] if extracted_paras and not extracted_paras[0].startswith("###") else desc_text)[:240]
        else:
            why_it_matters = f"Full report attributed to {source_name}."
            who_is_affected = "Readers tracking verified news updates across India."
            readers_searching = f"Complete coverage and source attribution for {clean_title}."
            content_markdown = f"{body_text}\n\n---\n\n**Original Source:** [{source_name}]({source_url})"
            summary_text = (extracted_paras[0] if extracted_paras and not extracted_paras[0].startswith("###") else desc_text)[:240]

    article_obj = {
        "id": art_id,
        "title": final_title,
        "slug": slug,
        "original_title": clean_title,
        "category": category,
        "topic": topic,
        "language": lang_code,
        "fomo_badge": "स्वास्थ्य वायर" if (is_hindi and category == "health") else ("न्यूज़ वायर" if is_hindi else ("Health Wire" if category == "health" else "News Wire")),
        "read_time": f"{read_mins} min read",
        "views_count": 0,
        "shares_count": 0,
        "published_at": now_iso,
        "updated_at": now_iso,
        "source_name": source_name,
        "source_url": source_url,
        "source_courtesy": f"Source: {source_name}",
        "image_url": img,
        "image_alt": final_title,
        "image_courtesy": f"Image: {photographer} ({img_license})",
        "image_photographer": photographer,
        "image_license": img_license,
        "fact_check_status": "Multi-Source Researched & Attributed" if ai_draft else "Wire Summary — Attributed to Primary Source",
        "tags": tags_str,
        "summary": summary_text,
        "content": content_markdown,
        "title_en": "" if is_hindi else final_title,
        "summary_en": "" if is_hindi else summary_text,
        "content_en": "" if is_hindi else content_markdown,
        "title_hi": final_title if is_hindi else "",
        "summary_hi": summary_text if is_hindi else "",
        "content_hi": content_markdown if is_hindi else "",
        "author_name": "ZestFeedX न्यूज़ डेस्क" if is_hindi else "ZestFeedX Wire Desk",
        "author_bio": "Aggregated wire summary attributed to primary news sources." if not is_hindi else "प्राथमिक समाचार स्रोतों पर आधारित संपादकीय वायर डेस्क।",
        "author_url": "https://zestfeedx.com/about/",
        "medical_reviewed": False,
        "medical_reviewer_name": "",
        "medical_reviewer_credentials": "",
        "why_it_matters_today": why_it_matters,
        "who_is_affected": who_is_affected,
        "what_readers_are_searching_for": readers_searching,
        "primary_source": source_name
    }
    return article_obj

# Load and Save Queue
def load_queue():
    if not os.path.exists(QUEUE_FILE):
        return {"collected": [], "approved": [], "published_history": []}
    try:
        with open(QUEUE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"collected": [], "approved": [], "published_history": []}

def save_queue(queue_data):
    try:
        with open(QUEUE_FILE, "w", encoding="utf-8") as f:
            json.dump(queue_data, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"[Queue] Error saving queue: {e}")

# Load and Update Status
def update_status(status_update):
    current = {}
    if os.path.exists(STATUS_FILE):
        try:
            with open(STATUS_FILE, "r", encoding="utf-8") as f:
                current = json.load(f)
        except Exception:
            current = {}
    current.update(status_update)
    try:
        with open(STATUS_FILE, "w", encoding="utf-8") as f:
            json.dump(current, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"[Status] Error saving status: {e}")

BORING_KEYWORDS = (
    "wordle", "connections hint", "strands hint", "crossword", "sudoku",
    "horoscope", "rashifal", "राशिफल", "पंचांग", "panchang", "lottery", "samrudhi", "karunya",
    "morning quiz", "daily puzzle", "stamps", "consultation on"
)

def is_boring_filler(title):
    low = (title or "").lower()
    return any(b in low for b in BORING_KEYWORDS)

def fetch_trending_keywords():
    """Fetch live Google Trends topics for India & Global (US) to prioritize high-interest trending stories."""
    trends = []
    for geo in ("IN", "US"):
        try:
            url = f"https://trends.google.com/trending/rss?geo={geo}"
            req = urllib.request.Request(url, headers=FEED_HEADERS)
            with urllib.request.urlopen(req, timeout=10) as resp:
                xml_data = resp.read()
            root = ET.fromstring(xml_data)
            for item in root.findall(".//item")[:25]:
                t = (item.findtext("title") or "").strip().lower()
                if t and len(t) >= 3:
                    trends.append(t)
        except Exception:
            pass
    print(f"[Trends] Loaded {len(trends)} live Google Trends topics (IN + US).")
    return trends

def _title_tokens(title):
    words = re.findall(r'[a-z0-9\u0900-\u097F]{3,}', (title or "").lower())
    stop = {"the", "and", "for", "with", "from", "that", "this", "after", "over", "into", "amid", "says", "india", "news", "latest", "live", "update"}
    return {w for w in words if w not in stop}

def rank_trending_candidates(items, trending_keywords):
    """Score candidates by Google Trends match, cross-portal coverage cluster, and breaking interest."""
    token_sets = [_title_tokens(it["title"]) for it in items]
    scored = []
    for idx, it in enumerate(items):
        if is_boring_filler(it["title"]):
            continue
        title_low = it["title"].lower()
        score = 0

        # 1. Google Trends match (+50 per matching trend topic)
        for tk in trending_keywords:
            if tk in title_low or (len(tk.split()) >= 2 and all(w in title_low for w in tk.split()[:2])):
                score += 50
                break

        # 2. Cross-portal coverage bonus (+30 per independent portal covering same story)
        t_set = token_sets[idx]
        if len(t_set) >= 3:
            cluster_sources = {it.get("source_name", "")}
            for j, other_set in enumerate(token_sets):
                if j == idx or not other_set:
                    continue
                inter = len(t_set & other_set)
                union = len(t_set | other_set)
                if union > 0 and (inter / union) >= 0.30:
                    cluster_sources.add(items[j].get("source_name", ""))
            if len(cluster_sources) >= 2:
                score += (len(cluster_sources) - 1) * 30

        # 3. High-interest breaking / global / viral signals
        high_interest = (
            "breaking", "alert", "surge", "crash", "record", "ban", "war", "attack",
            "earthquake", "ai", "openai", "google", "apple", "tesla", "rbi", "sensex",
            "nifty", "gold", "bitcoin", "world cup", "ipl", "kohli", "rohit", "modi",
            "trump", "isro", "nasa", "virus", "cancer", "भूकंप", "अलर्ट", "रिकॉर्ड", "बड़ा फैसला"
        )
        if any(h in title_low for h in high_interest):
            score += 15

        scored.append((score, idx, it))

    scored.sort(key=lambda x: (-x[0], x[1]))
    return [(s, it) for s, _, it in scored]

def main():
    print("=" * 65)
    print("🚀 ZESTFEEDX TRENDING & FULL-ARTICLE PUBLISHING ENGINE")
    print("=" * 65)

    if not acquire_lock():
        sys.exit(0)

    recent_errors = []

    try:
        existing_slugs, existing_titles, existing_images, max_id = get_existing_metadata()
        seen_images = set(existing_images)
        queue = load_queue()
        trending_keywords = fetch_trending_keywords()

        print(f"Loaded {len(existing_slugs)} published articles. Current max ID: {max_id}")

        # Step 1: Collect & rank trending stories across all portals per category
        print("\n--- PHASE 1: CROSS-PORTAL TRENDING ANALYSIS & FULL EXTRACTION ---")
        current_id = max_id + 1
        collected_this_run = []

        for cat, lang_feeds in FEEDS.items():
            for lang in ("en", "hi"):
                urls = lang_feeds.get(lang, [])
                if not urls:
                    continue
                print(f"Analyzing {cat.upper()} [{lang.upper()}] across {len(urls)} portals...")
                raw_candidates = []
                seen_cand_titles = set()
                for url in urls:
                    for it in fetch_feed_items(url, cat, recent_errors):
                        title = it["title"]
                        has_devanagari = bool(re.search(r'[\u0900-\u097F]', title))
                        if lang == "en" and has_devanagari:
                            continue
                        if lang == "hi" and not has_devanagari:
                            continue
                        if title in existing_titles or title in seen_cand_titles:
                            continue
                        seen_cand_titles.add(title)
                        raw_candidates.append(it)

                ranked = rank_trending_candidates(raw_candidates, trending_keywords)
                lang_collected = 0
                for trend_score, item in ranked:
                    title = item["title"]
                    test_slug = make_slug(title, cat, current_id)
                    if test_slug in existing_slugs:
                        continue

                    article = build_full_article(item, current_id, seen_images)
                    if not article:
                        continue
                    collected_this_run.append(article)
                    existing_titles.add(title)
                    existing_slugs.add(article["slug"])
                    current_id += 1
                    lang_collected += 1
                    print(f"  ✓ Trending [{cat.upper()}/{lang.upper()} | score={trend_score}] {article['title'][:58]}... ({article['source_name']}) -> {article['image_url']}")

                    if lang_collected >= 1:
                        break

        published_now = write_articles_to_seed(collected_this_run)

        history = queue.get("published_history", [])
        queue["published_history"] = (
            [{"title": a["title"], "slug": a["slug"], "published_at": a["published_at"]} for a in collected_this_run]
            + history
        )[:200]
        save_queue(queue)

        update_status({
            "last_run_at": now_utc().strftime("%Y-%m-%dT%H:%M:%SZ"),
            "last_run_ist": format_ist(),
            "timezone": "Asia/Kolkata (IST, UTC+05:30)",
            "status": "healthy" if len(recent_errors) < 3 else "warning",
            "approved_queue_size": len(queue.get("approved", [])),
            "published_count": len(existing_slugs),
            "failure_count": len(recent_errors),
            "recent_errors": recent_errors[-10:],
            "last_run_summary": f"Published {published_now} full articles with unique original feature images to seedArticles.ts."
        })

        print(f"\n✅ Published {published_now} full articles with unique original feature images to {SEED_FILE}.")

    finally:
        release_lock()

    return len(collected_this_run)

if __name__ == "__main__":
    main()
