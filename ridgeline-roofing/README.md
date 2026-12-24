# RidgeLine Roofing & Exteriors

A roof replacement estimator and inspection booking site for US homeowners, set in Austin, TX and Denver, CO. Move the size, pitch, and material, and the drawing, the itemized price, the financing, and the insurance split all update together. It opens in English, with a switch for Persian (right to left, Persian digits, metric hints).

**Live demo:** https://adelehshafi.github.io/ridgeline-roofing/ (in Persian: https://adelehshafi.github.io/ridgeline-roofing/?lang=fa)

![Home page](docs/home.jpg)

> This is a portfolio concept. The company, prices, time slots, and projects are samples. The "before" damage is drawn over stock photos. Everything stays in your browser, and no contractor, payment, or server is connected.

## What you can try

- **Price a roof.** Size, shape, pitch, stories, old layers, four materials, and add-ons. Each line is shown, from tear-off to the city permit and tax.
- **Check the claim.** See the first check, held depreciation, and deductible under replacement cost and actual cash value policies.
- **Look under the shingles.** Six layers, why each matters, and where corners get cut.
- **Drag before and after.** Four projects, filtered by material or city. One click sends a project's specs to the estimator.
- **Book an inspection.** Five steps with ZIP lookup, a two-week calendar, and an optional photo. Then move it, edit the note, cancel, or download the calendar file.
- **Print the estimate.** One Letter page. CSV and a share link work too.
- **Open the inspector (`>_`).** It logs each simulated request, runs five failures (409, 422, 429, 403, 503), and audits the live page.
- **Press Ctrl K or ⌘ K** to jump to anything.

| Estimator | Before and after |
|---|---|
| ![Estimator](docs/estimator.jpg) | ![Before and after](docs/gallery.jpg) |
| **Roof layers** | **Insurance claim helper** |
| ![Roof layers](docs/layers.jpg) | ![Insurance claim helper](docs/insurance.jpg) |
| **A slot taken while booking** | **Persian booking** |
| ![Slot conflict](docs/drill.jpg) | ![Persian booking](docs/booking-fa.jpg) |

![Mobile views in both languages](docs/mobile.jpg)

## How it works

`index.html` is one file with no framework and nothing to install. Fonts come from Google Fonts and photos from Unsplash. If a photo cannot load, a drawing takes its place.

- Money is integer cents and percentages are basis points, so the lines always add up to the total.
- The roof is drawn in 3D from the same numbers that set the price.
- A repeated booking request returns the same booking. If the slot is gone, the page offers the next open one. If the server is down, the request waits on the device and is sent again.
- A Content Security Policy allows the script by its hash. Typed text is only ever shown as text, and CSV cells cannot start a formula.

A real company needs these checks on a real server. The simulation shows the behaviour; it is not a security control. The page asks search engines not to index it, because the company is not real.

## Editing

The source is in [src/](src). After a change, run:

```
node src/build.mjs
```

To run the browser checks (needs Playwright), serve the folder and pass its address:

```
npx http-server -p 8123
node test/check.mjs http://localhost:8123/
```

They cover both languages, both themes, five widths, prices, booking, files, printing, and the failure drills.
