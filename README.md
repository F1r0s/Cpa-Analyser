# 🎯 CPA Research Hub — Games & Movies Niche Intelligence

A full-stack **Next.js 14** application for CPA marketers that scrapes **Google Trends**, **YouTube Data API**, and **TikTok** to surface search volume, competition difficulty, and geographic interest for any game or movie title.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔍 **Google Trends** | Relative interest score (0–100), trend direction, top countries by geo interest |
| ▶️ **YouTube API** | Total video count → volume score; view distribution → competition difficulty |
| 🎵 **TikTok Scraper** | Public hashtag post count → engagement proxy |
| 🎮 **Game / Movie Toggle** | Separate search paths for games and movies |
| 📱 **Mobile Game Mode** | Appends "mobile game" to refine searches |
| 🌍 **Geo Breakdown** | Top 3 countries with flag emojis and percentage bars |
| 💡 **CPA Insight** | Auto-generated strategic insight based on difficulty |
| ⚡ **In-memory Cache** | 1-hour cache to respect rate limits |
| 🚀 **Vercel-ready** | Single `vercel --prod` deployment |

---

## 🗂️ File Structure

```
cpa-marketing/
├── app/
│   ├── layout.tsx               # Root layout + SEO meta tags
│   ├── page.tsx                 # Main UI page
│   ├── globals.css              # Dark glassmorphism design system
│   └── api/
│       └── research/
│           └── route.ts         # POST /api/research (serverless)
├── components/
│   ├── SearchForm.tsx           # Input + type toggle + mobile checkbox
│   ├── ResultsCard.tsx          # Main results display
│   ├── PlatformBadge.tsx        # Per-platform SVG progress ring card
│   └── LoadingSpinner.tsx       # Animated loading state
├── lib/
│   ├── googleTrends.ts          # Google Trends unofficial JSON API
│   ├── youtube.ts               # YouTube Data API v3 client
│   └── tiktok.ts                # TikTok public hashtag scraper (cheerio)
├── types/
│   └── index.ts                 # Shared TypeScript interfaces
├── .env.local.example           # Environment variable template
├── next.config.js
├── tsconfig.json
├── vercel.json
└── README.md
```

---

## 🔑 Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your values:

```bash
cp .env.local.example .env.local
```

| Variable | Required | How to get |
|----------|----------|-----------|
| `YOUTUBE_API_KEY` | **Yes** | [Google Cloud Console](https://console.cloud.google.com/) → Enable YouTube Data API v3 → Create API Key |
| `NEXT_PUBLIC_SITE_URL` | No | Your Vercel domain (e.g. `https://cpa-hub.vercel.app`) |
| `CACHE_TTL_SECONDS` | No | Default: `3600` (1 hour) |

### Getting a Free YouTube API Key (5 minutes)

1. Go to [console.cloud.google.com](https://console.cloud.google.com/)
2. Create a new project (e.g. "CPA Research Hub")
3. Navigate to **APIs & Services → Library**
4. Search for **"YouTube Data API v3"** and **Enable** it
5. Go to **APIs & Services → Credentials**
6. Click **"+ Create Credentials" → API Key**
7. (Optional but recommended) Click **"Restrict Key"** → restrict to YouTube Data API v3
8. Copy the key into your `.env.local`

> **Free Quota**: 10,000 units/day. Each search costs ~100 units → ~100 searches/day for free.

---

## 🚀 Local Development

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.local.example .env.local
# Edit .env.local and add your YOUTUBE_API_KEY

# 3. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📦 Deploy to Vercel

### Option A: Vercel CLI (Recommended)

```bash
# Install Vercel CLI (if not already)
npm install -g vercel

# Login
vercel login

# Deploy to production
vercel --prod
```

During first deployment, Vercel will ask you to configure the project. Accept defaults.

### Option B: GitHub Integration

1. Push this repository to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import your GitHub repo
4. Vercel auto-detects Next.js — click **Deploy**

### Adding Environment Variables on Vercel

After linking your project:

```bash
vercel env add YOUTUBE_API_KEY
# Paste your key when prompted
```

Or via the Vercel Dashboard:
1. Project Settings → **Environment Variables**
2. Add `YOUTUBE_API_KEY` for **Production**, **Preview**, and **Development**

---

## 🔌 API Reference

### `POST /api/research`

**Request Body:**
```json
{
  "query": "Candy Crush",
  "type": "game",
  "isMobile": true
}
```

| Field | Type | Values |
|-------|------|--------|
| `query` | string | 2–100 characters |
| `type` | string | `"game"` or `"movie"` |
| `isMobile` | boolean | `true` / `false` |

**Response:**
```json
{
  "query": "Candy Crush",
  "type": "game",
  "isMobile": true,
  "overallSearchVolumePct": 85,
  "difficulty": "Low",
  "difficultyScore": 28,
  "topCountries": [
    { "country": "United States", "countryCode": "US", "percentage": 100, "flag": "🇺🇸" },
    { "country": "India",         "countryCode": "IN", "percentage": 72,  "flag": "🇮🇳" },
    { "country": "Brazil",        "countryCode": "BR", "percentage": 58,  "flag": "🇧🇷" }
  ],
  "platforms": [
    { "platform": "google",  "searchVolumePct": 82, "trend": "stable",  "available": true },
    { "platform": "youtube", "searchVolumePct": 91, "postCount": "4.2M videos", "trend": "rising", "available": true },
    { "platform": "tiktok",  "searchVolumePct": 78, "postCount": "820M posts", "trend": "rising", "available": true }
  ],
  "cachedAt": 1719703200000
}
```

### `GET /api/research`

Health check endpoint:
```json
{ "status": "ok", "version": "1.0.0" }
```

---

## ⚠️ Rate Limits & Notes

| Platform | Limit | Notes |
|----------|-------|-------|
| Google Trends | ~10 req/min per IP | Built-in 1hr cache mitigates this |
| YouTube Data API | 10,000 units/day (free) | ~100 searches/day; upgrade for more |
| TikTok | No official limit | Public page scraping, no auth needed |

- Results are **cached in-memory** for 1 hour by default. Repeated searches for the same query within 1 hour return cached data instantly.
- The Vercel `vercel.json` sets a **30-second timeout** for all API routes (requires Vercel Pro for >10s; free tier caps at 10s — all 3 sources run in parallel so this is usually sufficient).

---

## 🛡️ Legal & Compliance

- **Google Trends**: Uses the public unofficial JSON API (same data the website uses). No scraping of HTML pages.
- **YouTube**: Official YouTube Data API v3 with proper API key — fully compliant.
- **TikTok**: Scrapes the public hashtag page (no login, no private data). Same data visible to any anonymous visitor.
- All data is used for **research purposes** only. Users are responsible for complying with each platform's Terms of Service.

---

## 🧪 Example User Flows

**Mobile Game Example:**
1. Type `"Candy Crush"` → select **Game** → enable **Mobile Game**
2. API searches for `"Candy Crush mobile game"` across all platforms
3. Results show: Volume 85%, Difficulty Low, Top: 🇺🇸 USA, 🇮🇳 India, 🇧🇷 Brazil

**Movie Example:**
1. Type `"Inception"` → select **Movie**
2. API searches for `"Inception movie"` across all platforms
3. Results show: Volume 72%, Difficulty Medium, Top: 🇺🇸 USA, 🇬🇧 UK, 🇨🇦 Canada

---

## 🤝 Contributing

Pull requests welcome. For major changes, open an issue first.

---

## 📄 License

MIT
"# Cpa-Analyser" 
