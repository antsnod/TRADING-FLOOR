# Trading Floor — Beta Demo

A private beta demo with NDA gating, AI-personalized stock picks, live market data, predictive analysis, and portfolio backtesting. All API keys hidden server-side. NDA signatures and tester feedback delivered automatically to your email.

## What's in this folder

```
trading-floor/
├── public/
│   └── index.html          ← The demo (no API keys, safe to share publicly)
├── api/                    ← Vercel serverless functions
│   ├── analyze.js          ← Anthropic API proxy
│   ├── quote.js            ← Finnhub real-time quote proxy
│   ├── history.js          ← Finnhub historical data proxy
│   ├── nda.js              ← Receives signed NDAs, emails you
│   └── feedback.js         ← Receives feedback + session, emails you
├── package.json
├── vercel.json
└── .env.example            ← Copy to .env.local for local dev
```

## Deployment guide (Vercel)

### Step 1 — Get your API keys

You need 3 keys plus an email address. If you already have the first two from earlier, skip ahead.

| Service | Why | Get it from | Cost |
|---|---|---|---|
| **Anthropic** | AI picks + analysis | console.anthropic.com → API Keys | ~$0.20/session |
| **Finnhub** | Live market data | finnhub.io → Dashboard | Free (60 calls/min) |
| **Resend** | Email delivery | resend.com → API Keys | Free (100/day) |

For Resend specifically: sign up, click "API Keys" in the sidebar, click "Create API Key", give it any name, copy the key (starts with `re_`).

### Step 2 — Push to GitHub (recommended) or use Vercel CLI

**Option A: GitHub (easier for ongoing changes)**
1. Create a new GitHub repo (private) called `trading-floor`
2. Upload this entire folder to it (drag and drop on github.com works fine)
3. Continue to Step 3

**Option B: Vercel CLI (faster one-off)**
1. Install: `npm i -g vercel`
2. From this folder: `vercel`
3. Follow prompts, then skip to Step 4

### Step 3 — Deploy on Vercel

1. Go to **vercel.com**, sign up with your GitHub account (free)
2. Click **Add New → Project**
3. Select your `trading-floor` repo
4. Leave all defaults — Vercel auto-detects the `vercel.json` config
5. **DON'T DEPLOY YET** — first add environment variables (Step 4)

### Step 4 — Set environment variables

In the Vercel project setup screen (or later in **Project → Settings → Environment Variables**), add these 4:

| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic key (starts with `sk-ant-`) |
| `FINNHUB_KEY` | `d7l791hr01qm7o0apkl0d7l791hr01qm7o0apklg` |
| `RESEND_API_KEY` | Your Resend key (starts with `re_`) |
| `NOTIFICATION_EMAIL` | The email you want NDA + feedback notifications sent to |

Apply each to "Production, Preview, and Development" (the default).

### Step 5 — Deploy

Click **Deploy**. Wait ~30 seconds. You'll get a URL like `trading-floor-abc123.vercel.app`.

### Step 6 — Test it yourself first

1. Open your Vercel URL
2. Sign the NDA with your real email — this is your test
3. Check your inbox: you should receive an "🔐 NDA Signed" email within 60 seconds
4. Run the questionnaire all the way through
5. Submit feedback at the end
6. Check your inbox again: you should receive a "📝 Feedback received" email with the full session log

If both emails arrive, you're production-ready. Share the URL.

## What testers will experience

1. They click your link → land on the NDA page
2. Sign the NDA → you receive an email instantly
3. The demo unlocks — they answer 7 questions
4. AI generates 4 main picks + 4 wild cards with live data and predictive analysis
5. Portfolio performance chart loads (1Y reliable; 3Y/5Y depends on your Finnhub plan)
6. They submit feedback → you receive a beautifully formatted email with everything

No API keys for them to manage. No friction. They just use it.

## Custom domain (optional)

In Vercel: **Project → Settings → Domains** → add your custom domain. Recommended names: `tradingfloor.app`, `tradingfloor.beta`, `tradingfloor.io`. Buy at Namecheap (~$15/yr) and Vercel walks you through DNS setup.

## Cost estimate for 30-tester beta

- Vercel: **$0** (well under free tier)
- Resend: **$0** (well under 100/day)
- Finnhub: **$0** (free tier handles it)
- Anthropic: **~$10-20** (depends how many sessions per tester)

Total: ~$10-20 for the entire beta phase.

## Spending control (recommended)

Set a monthly cap on Anthropic to avoid surprises:
1. Go to console.anthropic.com → Plans & Billing
2. Set a monthly spend limit of $25
3. You'll get an email alert when you hit it

## Local development (optional)

If you want to test changes locally before deploying:
1. Install Node 18+
2. Install Vercel CLI: `npm i -g vercel`
3. Copy `.env.example` to `.env.local` and fill in real values
4. Run: `vercel dev`
5. Open http://localhost:3000

## Troubleshooting

**"500 Server misconfigured" error in console**
→ An environment variable is missing. Check Vercel → Project → Settings → Environment Variables.

**Emails not arriving**
→ First-time Resend submissions sometimes hit spam. Check spam folder. Also verify NOTIFICATION_EMAIL is set correctly.

**Performance chart shows "Historical data unavailable"**
→ Finnhub free tier limits historical to ~1 year. The 3Y/5Y views need Finnhub's $49/mo plan. The 1Y view should always work.

**Picks load but predictions don't**
→ Check Anthropic credit balance at console.anthropic.com.

---

Built for Trading Floor private beta. v1.0
