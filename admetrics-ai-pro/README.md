# AdMetrics AI Pro

An ad automation desk for Meta, Google, TikTok, and Telegram that adjusts bids, stops spending on fake clicks, and explains each decision.

**[Open the live demo](https://adelehshafi.github.io/admetrics-ai-pro/)** · [Persian version](https://adelehshafi.github.io/admetrics-ai-pro/?lang=fa)

> **Status:** Client-side interactive demo. No live backend or payments connected. Campaigns, audiences, and rates are samples, and the page sends nothing to any ad platform. The Persian version covers Telegram Ads only.

![AdMetrics dashboard](docs/dashboard.jpg)

## The business problem

Ad budgets are easiest to lose when nobody is watching. Bots click, a competitor starts a bid war, and a rule that sounded sensible turns out to be expensive. Teams need automation they can test first and question later.

## Try it in 60 seconds

1. Press **See a fake-click attack** and watch the campaign freeze and the IP ranges get blocked with `403`.
2. Turn the protection off and run the attack again to compare the cost.
3. Run **Ad platform rate limit** and see how 40 bid changes are queued after a `429`.
4. Change a rule and compare it with fixed bids in the seven-day backtest.
5. Open **Weekly report** and export the week as CSV or PDF.
6. Open **System & Security Inspector** at the bottom of the page: a live API trace, failure scenarios, a before-and-after code diff, and a self-audit.
7. Switch between English and Persian with **EN | FA**, or press Ctrl+K (⌘K on a Mac) for every command.

## Architecture and edge cases

| Problem or failure | How the demo handles it | Production pattern |
| --- | --- | --- |
| A burst of clicks brings no joins | Freezes the campaign and blocks the suspect ranges with `403` | Stream-based detection with a review step for refunds |
| Forty bid changes are sent at once | Queues them and backs off with random delays after `429` | Token bucket in Redis, shared by all servers |
| A new rule might waste money | Replays it over the same simulated week | Backtest on stored history before release |
| A competitor raises bids sharply | A high-price guard limits the response | Bid ceilings with alerts |
| The exchange rate jumps | The Python reference locks the rate when it moves more than 5% | Cached rate source with an approval step |

## Flow

```text
Simulated auction --> Rules engine (every 15 min) --> Bid decision + reason
        |                     ^                              |
        v                     |                              v
  Click checks          7-day backtest                 Request queue
        |                                                    |
        v                                                    v
  Freeze + 403                                    Token bucket, retry on 429
```

## Security, accessibility, and scope

| In this browser demo | Added by a production backend |
| --- | --- |
| A seeded auction model generates the numbers | Real campaign data from an agreed connection |
| Freezes, limits, and refunds are simulated | Enforcement on the server, with an audit trail |
| Exports are created in the browser | Scheduled reports with access control |
| No accounts or keys are used | Sign-in, roles, and secret storage |

`server/` contains tested Python reference code for the rate limiter, exchange-rate guard, and reporting day. The live page does not call it. Telegram's public API list does not include an advertiser API for Telegram Ads, so a live version needs a connection agreed with the ad account or reseller. Meta, Google, and TikTok have their own advertiser APIs, which this demo does not call. There is no affiliation with any of these companies.

## Local preview

1. Download this folder and open `index.html` in a browser. No build step is required.
2. To host it, publish the folder with GitHub Pages.

To work on the source, run `npm install`, `npm run build`, and `npm test`. For the Python reference, run `pip install -r requirements.txt` and `pytest` inside `server/`.

## Credits

Chart.js (MIT), Lucide (ISC), and the Vazirmatn, Plus Jakarta Sans, and JetBrains Mono typefaces (OFL 1.1).

## Related demos and contact

[OmniSync Pro](https://adelehshafi.github.io/ecommerce-erp-sync-demo/) uses queues and retries for stock. [Estima](https://adelehshafi.github.io/estima-demo/) is another tool built around rules and costs.

To discuss a similar project, see [github.com/Adelehshafi](https://github.com/Adelehshafi).
