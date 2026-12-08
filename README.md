# LinkGuard – Broken Link Detection System (MERN)

A full-stack broken-link scanner with a React dashboard, Express API, link crawler, and optional MongoDB persistence.

## Features
- Scan a public website and discover its page links.
- Check discovered URLs for HTTP failures, timeouts, and invalid URLs.
- Dashboard metrics: total, working, broken, scan time, and health percentage.
- Broken-link details with status codes and source pages.
- Scan history and report details.
- Responsive layout inspired by the supplied LinkGuard reference image.

## Requirements
- Node.js 18+
- npm
- MongoDB (optional; without `MONGO_URI`, the API keeps scan history in memory until the server restarts)

## Run locally

### 1. Backend
```bash
cd server
copy .env.example .env
npm install
npm run dev
```
On macOS/Linux use `cp .env.example .env`.

### 2. Frontend
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Open the Vite URL shown in the terminal (normally http://localhost:5178).

### MongoDB
Set `MONGO_URI` in `server/.env` to your local or Atlas connection string to persist scan reports.

## Important notes
- Only scan websites you own or are authorized to test. Respect site terms, rate limits, and robots policies.
- The scanner limits crawl depth, page count, concurrency, and request timeouts to reduce load.
- Private/local network targets are blocked by the API to reduce SSRF risk.
- A scanner cannot automatically know the correct replacement for a broken URL. “Inspect” opens the URL and source page so you can decide the correct fix.
- Some sites block automated requests, require JavaScript rendering, or return different results to bots. A timeout or access-denied response is not necessarily proof that a link is permanently broken.
