# Aurelia Atelier

A concept site for a private aesthetic and dental clinic, with working tools instead of static pages. It opens in English, with a button for Persian (right to left, Persian calendar, toman).

**Live demo:** https://adelehshafi.github.io/aurelia-atelier/ (in Persian: https://adelehshafi.github.io/aurelia-atelier/?lang=fa)

![Home](docs/home.jpg)

> This is a design concept. The clinic, its team, ratings, reviews, prices, and phone numbers are fictional. The before and after images are illustrations. Nothing you type leaves your browser.

## What you can try

- **Find a treatment.** Three questions return a plan with the reason for it, the time it takes, and the price range.
- **Compare treatments.** Search by concern, sort, filter, and put up to three side by side.
- **Drag before and after.** The slider and a small smile studio respond to mouse, touch, and arrow keys.
- **Estimate the cost.** Tooth count, care level, insurance, and monthly payments update as you choose. Save or print the result.
- **Book a visit.** Five steps, with live slots in the clinic's time zone, a calendar file, and a printed receipt. Reschedule or cancel it afterwards.
- **Open the inspector.** It shows each simulated API call and runs four failures: two people booking one slot, a rate limit, an invalid payload, and an unauthorized read.
- **Press Ctrl K or ⌘ K** to jump to anything.

| Before and after | Cost estimate |
|---|---|
| ![Before and after](docs/before-after.jpg) | ![Estimator](docs/estimator.jpg) |
| **Booking** | **Persian** |
| ![Booking](docs/booking.jpg) | ![Persian home](docs/home-fa.jpg) |

![Mobile views in both languages](docs/mobile.jpg)

## How it works

`index.html` is one file with no framework and no build step on the server. Fonts are embedded, and the only outside requests are photos from Unsplash. If a photo fails to load, a drawn illustration takes its place.

The API is simulated in the page: slots come from a seeded generator, bookings use an idempotency key, and a conflict returns 409 with the nearest free times. A Content Security Policy blocks script connections, and user input is only ever written as text.

The page asks search engines not to index it, because the clinic is not real.

## Languages and accessibility

- Every step, message, image description, and the calendar file follow the chosen language. Switching mid-booking keeps the step, the choices, and the form.
- Descriptions say what a picture shows. The before and after drawings are labelled as illustrations.
- The inspector's self-audit is a quick sample of the live page, not a full accessibility or security audit.

## Editing

The source is in [src/](src). After a change, run:

```
node src/build.mjs
```

It needs Node 18 or newer and no packages. To check the result in a real browser (both languages, both themes, five widths, booking, keyboard, images), install Playwright and run:

```
node test/check.mjs
```
 Copy for both languages is in `src/i18n.js`; treatments, specialists, and prices are in `src/data.js`.

## Credits

Photos: Unsplash. Fonts: Cormorant Garamond, Plus Jakarta Sans, JetBrains Mono, and Vazirmatn, all under the SIL Open Font License.
