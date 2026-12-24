# Aurelia Atelier

A clinic website concept that takes a visitor from "what would suit me?" to a booked consultation.

**[Open the live demo](https://adelehshafi.github.io/aurelia-atelier/?lang=en)** · [Persian version](https://adelehshafi.github.io/aurelia-atelier/?lang=fa)

> **Status:** Client-side interactive demo. No live backend or payments connected. The clinic, its team, prices, ratings, and reviews are fictional.

![Aurelia Atelier home page](docs/home.jpg)

## The business problem

Private clinics lose people between interest and appointment. Visitors want to know the likely plan, price, and recovery time before they hand over their details. When the site cannot answer, the front desk does it by phone, one call at a time.

## Try it in 60 seconds

1. Answer the three questions under **Find your treatment** and read the suggested plan.
2. Drag a before and after study, or move it with the arrow keys.
3. Book a consultation in five steps, then download the `.ics` calendar file.
4. Open **System & Security Inspector** and run the `409`, `429`, `422`, and `403` drills.
5. Switch **EN | FA** halfway through a booking. Your step and choices stay in place.

## Architecture and edge cases

| Problem or failure | How the demo handles it | Production pattern |
| --- | --- | --- |
| Two patients choose the same slot | The second request gets `409` and the nearest free times | Database transaction with a unique rule on specialist and time |
| A booking is sent twice | An idempotency key identifies the repeat | Key stored on the server with the first response |
| Too many requests arrive at once | A token bucket returns `429` | Shared limiter at the API or gateway |
| A malformed booking is submitted | The payload is refused with `422` | The same schema enforced on the server |
| Staff open notes outside their role | A drill shows a `403` refusal | Server-side roles with an access log |

## Flow

```text
Treatment matcher --> Cost estimate --> Five-step booking
                                              |
                                              v
                                   Simulated booking API
                                      |            |
                                 slot is free   slot is taken
                                      |            |
                                      v            v
                               Receipt + .ics   409 + nearest times
```

## Security, accessibility, and scope

| In this browser demo | Added by a production backend |
| --- | --- |
| Slots, bookings, and API responses are simulated | Real availability and database transactions |
| Typed details stay in the browser | Encrypted storage, consent records, and retention rules |
| Drills show the expected responses and protect nothing real | Server-side sign-in, roles, and rate limits |
| A Content Security Policy blocks script connections, and input is written as text | Security headers, secret storage, and monitoring |

Keyboard use, focus, and image descriptions were part of the build. The built-in audit is a quick check of the live page, not a full accessibility or security review.

## Local preview

1. Download this folder and open `index.html` in a browser. No build step is required.
2. To host it, publish the folder with GitHub Pages.

The source is in `src/`. After editing it, run `node src/build.mjs`.

## Credits

Photos: Unsplash. Fonts: Cormorant Garamond, Plus Jakarta Sans, JetBrains Mono, and Vazirmatn, under the SIL Open Font License.

## Related demos and contact

[Villa Booking](https://adelehshafi.github.io/villa-booking-demo/) covers reservations and conflicts in more depth. [Estima](https://adelehshafi.github.io/estima-demo/) covers estimates and printed documents.

To discuss a similar project, see [github.com/Adelehshafi](https://github.com/Adelehshafi).
