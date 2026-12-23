# AdMetrics AI Pro

An interactive demo of a Telegram Ads automation desk: it adjusts bids every 15 minutes, blocks bot traffic, pauses weak channels, and explains each decision. It opens in English, with a button for Persian (right to left).

**Live demo:** https://adelehshafi.github.io/admetrics-ai-pro/ (in Persian: https://adelehshafi.github.io/admetrics-ai-pro/?lang=fa)

![Dashboard](docs/dashboard.jpg)

> This is a portfolio piece with simulated data. Campaigns, channels, the exchange rate, IP ranges, and API paths are samples. The page sends no requests to Telegram.

## What you can try

- **Run the clock.** One second is one simulated minute, and the engine runs every 15. Jump to midnight to see the night rule lower every bid.
- **Change a bid.** The slider predicts daily reach, win chance, and cost per member before any budget is spent.
- **Edit the rules.** Each change is replayed over the past 7 days and compared with fixed manual bids. You can also build your own rule.
- **Cause a crisis.** The console runs a bot attack, an API rate limit (429), a bid war, and an exhausted audience. Turn the protection off and run it again to see what it costs.
- **Export the week.** A one-page PDF, a print view, or a CSV file.

| Bot attack | Rules and backtest |
|---|---|
| ![Bot attack scenario](docs/bot-attack.jpg) | ![Rules](docs/rules.jpg) |
| **Campaigns and bid forecast** | **Code before and after** |
| ![Campaigns](docs/campaigns.jpg) | ![Code comparison](docs/code-diff.jpg) |

<img src="docs/mobile.jpg" alt="Mobile view" width="280">

## How it works

The numbers are not typed in. A small auction model ([src/engine.js](src/engine.js)) simulates 12 campaigns in 15-minute steps: hourly demand, competitor pressure, win rate, bot share, audience fatigue, and daily budgets. The random variation depends only on the campaign and the step, so two sets of rules face exactly the same week. That is what makes the comparison fair.

| Part | File |
|---|---|
| Auction model and rules | `src/engine.js` |
| Dashboard, campaigns, rules | `src/ui.js` |
| Scenarios, live log, code comparison | `src/console.js` |
| Report and PDF writer | `src/report.js` |
| Server-side reference (Python, Redis) | `server/` |

`index.html` is the finished page. Chart.js, the fonts, and the icons are embedded in it, so it needs no build step, no CDN, and no network.

The corrected code shown in the console comes straight from `server/`, which has its own tests:

- `rate_limiter.py`: shared token bucket in Redis, priority queue, backoff with jitter
- `fx_guard.py`: cached euro rate that locks when it moves more than 5%
- `tehran_time.py`: reporting days that follow Asia/Tehran, wherever the server runs

## Using it with real campaigns

Telegram's [public API list](https://core.telegram.org/api) does not include an advertiser API for Telegram Ads, so a live version needs a connection agreed with the ad account or reseller. Two platform rules shaped the design: [ads are billed per 1,000 views, and target channels cannot be edited after an ad is created](https://ads.telegram.org/getting-started). That is why bot cost is counted in views, and why an exhausted campaign is rebuilt as a copy.

## Development

```bash
npm install
npm run build    # writes index.html from src/
npm test         # engine tests

cd server
pip install -r requirements.txt
pytest
```

Chart.js (MIT), Vazirmatn (OFL 1.1), Lucide (ISC).
