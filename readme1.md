# Website Uptime Monitor

A website that watches other websites, shows whether each one is UP, SLOW or
DOWN, tracks uptime % and response time, and uses AI to explain problems in
simple words.

**Live demo:** (https://uptime-monitor-cyan.vercel.app/)

## Features
- Add and remove websites to monitor
- Dashboard: status (UP / SLOW / DOWN), 24-hour uptime %, response-time chart,
  and a strip of recent check results
- AI explanation of the cause when a site has a problem
  (e.g. "The SSL certificate has expired")

## How to run it
1. Install Node.js 20 or newer.
2. Clone the repo and install:
   ```bash
   git clone https://github.com/sree581/uptime-monitor.git
   cd uptime-monitor
   npm install
   ```
3. Create a free Postgres database at https://neon.tech and copy its
   connection string.
4. Create a free Gemini API key at https://aistudio.google.com/apikey
5. Copy `.env.example` to `.env.local` and fill in the values:
   ```
   DATABASE_URL=...
   GEMINI_API_KEY=...
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
6. Start the app: `npm run dev` and open http://localhost:3000

Tables are created automatically on first run. No API keys are stored in the
repository.

## How the checks work
- Each check sends an HTTP GET request (follows redirects, 10 second timeout).
- **UP**: HTTP status below 400 and response time of 2 seconds or less.
- **SLOW**: the site responds correctly but takes more than 2 seconds.
- **DOWN**: no response (DNS failure, SSL error, connection refused, timeout)
  or an HTTP error status of 400 or higher.
- **Uptime %**: share of checks in the last 24 hours that were not DOWN
  (SLOW counts as up).
- **How often**: every 60 seconds while the dashboard is open, and every 5
  minutes from an external scheduler (cron-job.org) that calls `/api/check`,
  because Vercel's free plan allows only one cron run per day. A site is never
  re-checked within 50 seconds of its previous check.
- All sites are checked in parallel.

## How the AI explanation works
1. The checker captures the real technical error, such as `CERT_HAS_EXPIRED`,
   `ENOTFOUND`, `TIMEOUT` or an HTTP status code.
2. That data is sent to Google Gemini (model set by `GEMINI_MODEL`) with a
   prompt asking for a 1-2 sentence plain-language cause and one thing to check.
   The prompt tells the model to use only the data provided.
3. If the AI call fails or no key is set, a built-in rule-based explanation
   is shown instead, so the dashboard never has an empty explanation.
4. The AI is only called when a problem is new (different from the previous
   check), which saves free-tier quota.

## Project structure
- `lib/checker.js`: performs a check and decides UP / SLOW / DOWN
- `lib/explain.js`: AI explanation plus rule-based fallback
- `lib/monitor.js`: runs a check and saves the result
- `lib/db.js`: database connection and table creation
- `lib/url.js`: validates URLs and blocks private/local addresses
- `app/api/*`: API routes (sites, check)
- `app/page.js`, `app/components/SiteCard.js`: dashboard

## Design choices
- **Next.js** gives the frontend and API in one project and deploys easily on
  Vercel.
- **Neon Postgres** because Vercel serverless functions have no persistent disk.
- **External scheduler** for background checks, because of Vercel's free-plan
  cron limit.
- **AI explains real error data** instead of guessing, with a fallback.
- Private and local URLs are blocked so the monitor cannot be used to probe
  internal networks.

## AI tools I used
I used Claude to help plan the architecture and write the first version of the
code, and Google Gemini inside the app for explanations. I tested each status
type myself (UP, SLOW, DOWN with expired SSL, unknown domain and server
errors) and fixed Next.js 16 compatibility issues along the way.

## What I would improve
- Retry once before marking a site DOWN to avoid false alarms
- Email or Telegram alerts when a site goes down
- User accounts, with each user seeing only their own sites
- Treat 401/403 differently, since some sites block bots
- Warn before an SSL certificate expires
- Per-site check intervals and longer history