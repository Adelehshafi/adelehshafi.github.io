# Meridian Wholesale

A B2B wholesale portal you can use, not just look at: spreadsheet-style ordering, volume prices, buyer approvals, a credit line, and freight. It opens in English, with a switch for Persian (right to left, Persian calendar, toman).

**Live demo:** https://adelehshafi.github.io/meridian-wholesale/ (in Persian: https://adelehshafi.github.io/meridian-wholesale/?lang=fa)

![Order matrix](docs/home.jpg)

> This is a portfolio concept. The company, products, prices, exchange rates, and orders are samples. Everything stays in your browser, and no payment, ERP, or server is connected.

## What you can try

- **Order like a spreadsheet.** Type quantities and move with the arrow keys. Minimums and carton sizes are checked, with a one-click fix.
- **Unlock volume prices.** Each product has four price breaks, and mixed finishes count together. The page shows how many more units reach the next break and what that saves.
- **Paste from Excel.** Every row is checked before anything changes.
- **Switch roles.** Guest, buyer, gold distributor, and VP admin each get their own prices, credit line, and rights. A buyer order above $5,000 waits for the VP admin.
- **Plan the freight.** EXW, FOB, CIF, and DDP change the cost and delivery time. The pallet meter shows when a cheaper rate starts.
- **Print a proforma.** One A4 page with a QR code that scans.
- **Open the inspector.** It logs each simulated request, runs four failures (409, 422, 429, 403), and audits the live page.
- **Press Ctrl K or ⌘ K** to jump to anything.

| Analytics | Approvals |
|---|---|
| ![Analytics](docs/analytics.jpg) | ![Approvals](docs/approvals.jpg) |
| **Paste from Excel** | **Persian proforma** |
| ![Import preview](docs/import.jpg) | ![Persian proforma](docs/invoice-fa.jpg) |

![Mobile views in both languages](docs/mobile.jpg)

## How it works

`index.html` is one file with no framework, no outside requests, and nothing to install. Fonts and drawings are embedded.

- Money is integer minor units, and percentages are basis points. Lines, charges, and totals always add up in every currency.
- Typing updates only the cells that changed, so the table is never rebuilt under the cursor.
- A simulated server prices every order again, checks quantities, stock, and credit, and returns the same order when a request is repeated with the same key.
- A Content Security Policy allows one script by its hash. Pasted text is only ever shown as text.

A real shop needs these checks on a real server. The simulation shows the behaviour; it is not a security control. The page asks search engines not to index it, because the company is not real.

## Editing

The source is in [src/](src). After a change, run:

```
node src/build.mjs
```

`node test/check.mjs` runs the browser checks (needs Playwright): both languages, both themes, five widths, orders, approvals, printing, and the failure drills.
