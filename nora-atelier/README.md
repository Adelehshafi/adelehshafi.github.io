# آتلیه نورا (Nora Atelier)

A small Persian shop for a seller who works through Telegram: photos, prices that change daily, an instant receipt, and one button that hands the order over to a Telegram chat. No WordPress, no plugins, one HTML file.

**Live demo:** https://adelehshafi.github.io/nora-atelier/

**Same shop, second catalogue (consoles and games):** https://adelehshafi.github.io/nora-atelier/?sample=game

![Home](docs/home.jpg)

> This is a portfolio concept. The shop, products, prices, and sample orders are invented. Everything stays in your browser. No server or payment is connected.

## What you can try

- **Buy something.** Pick a colour and size, use the code `WELCOME5`, and get a receipt with a tracking code, Persian date, and a QR code that scans.
- **Send it to Telegram.** The message is written for you. Without a shop ID, Telegram asks which contact to use. The receipt can also be copied, printed, or saved as a PNG.
- **Open the admin panel** (demo PIN 1234). Drop a photo, type a price, publish. Photos are checked, resized, and compressed in the browser.
- **Change prices.** Edit in place, or raise all prices by a percentage with a preview and undo. A shop open in another tab updates at once.
- **Post to a channel.** Copy today's price list or a ready caption for one product.
- **Open the inspector.** It logs each simulated request, runs four failures (409, 413, 422, 429), and audits the live page.

| Receipt | Prices |
|---|---|
| ![Receipt](docs/receipt.jpg) | ![Prices](docs/prices.jpg) |
| **Upload** | **Second catalogue** |
| ![Upload](docs/upload.jpg) | ![Games](docs/game.jpg) |

![Mobile](docs/mobile.jpg)

## How it works

- Typed text is only ever added as text nodes. The code has no `innerHTML`.
- A Content Security Policy allows two scripts by hash and blocks every outside request. Fonts and photos are embedded, after the code, so the shop works before they arrive.
- Prices are whole tomans. The order is priced again when it is placed, stock is checked, and a repeated request returns the same receipt.
- The PIN, the API, and the receipt check run in the browser, so they show the behaviour. A real shop needs them on a server.

## Editing

The source is in [src/](src). After a change, run `node src/build.mjs`. `node test/check.mjs` runs the browser checks (needs Playwright).

Photos are from [Unsplash](https://unsplash.com/license). Fonts are Vazirmatn and JetBrains Mono (SIL Open Font License).
