# Crypto Tracker

## Application Overview

A React single-page application for tracking cryptocurrency prices, market
capitalisation and price history, backed by the CoinGecko REST API. The home
page is a searchable, sortable, paginated market table; selecting a coin opens a
detail page with a price chart. A local watchlist and a light/dark theme persist
between visits. There is no backend of its own — the browser talks to CoinGecko
directly.

## Key Features

- **Market table** of the top 100 coins: rank, price, 24-hour change, market cap
  and a sparkline, with **search** by name or symbol, **sortable columns** in
  both directions, and **pagination**.
- **Watchlist** — star any coin and filter the table down to just those, with
  the selection persisted locally.
- **Coin detail pages** at `/coin/:coinId` with a price-history chart, plus a
  404 route for unknown paths.
- **Currency switching** across the whole application.
- **Light and dark themes**, persisted and defaulting to the system preference.
- **Explicit API error handling** — connection failures and rate limiting (HTTP
  429) produce their own messages rather than a generic failure.
- **Request cancellation** on unmount or navigation, so a superseded response
  cannot render over a newer view.
- **CI** running lint, tests and a production build on Node 20 and 22.

## Technology Stack

| Layer | Technology |
|---|---|
| Framework | React 18, React Router 6 |
| Build tooling | Vite 5 |
| Styling | Plain CSS, imported per component |
| State | React Context plus hooks; `prop-types` at runtime |
| Testing | `node:test` against the pure logic modules |
| Linting | ESLint 8 with React, React Hooks and React Refresh plugins |
| External service | [CoinGecko API v3](https://docs.coingecko.com) |
| Node | 20 or 22 (as tested in CI) |

## Technical Implementation

**A single API access point.** `lib/coingecko.js` is the only module that
performs network calls. It builds URLs through `URL`/`URLSearchParams`, skipping
`undefined` and `null` parameters, and attaches the demo API key as a header
when one is configured — so error translation, header handling and cancellation
are defined once rather than per component.

**Errors are translated at the boundary.** A network failure becomes a
human-readable connection message and HTTP 429 becomes a rate-limit message,
while `AbortError` is deliberately re-thrown unchanged — callers must
distinguish a deliberate cancellation from a real failure, and must not render
an error for a request they themselves cancelled.

**Logic separated from rendering.** Sorting, formatting, chart preparation,
storage and theme resolution each live in their own dependency-free module under
`src/lib`. That is what allows the test suite to run under plain `node:test`
with no DOM, bundler or test framework — 74 tests covering sort stability and
direction, formatting, chart scaling, guarded storage reads, and theme
resolution including corrupt stored values and a `matchMedia` that throws.

**Derived view state.** The home page keeps only query, sort, page and
watchlist-filter state, and derives the visible rows through chained `useMemo`
stages: filter, then sort, then slice. The page count is floored at 1 and the
current page clamped against it, so narrowing a search while on a later page
cannot leave the table showing an empty slice.

**Graceful key absence.** The API key is optional: without one the app falls
back to CoinGecko's unauthenticated public tier at a lower rate limit. The CI
build deliberately runs with no key, which also proves the build does not depend
on one.

## Installation & Execution

Requires Node 20 or newer.

```bash
npm install
```

An API key is optional — without one the app uses CoinGecko's public tier. To
supply one: `cp .env.example .env`, then set `VITE_COINGECKO_API_KEY`.

> Vite inlines any `VITE_*` variable into the client bundle, so this value is
> visible to anyone who opens the site. Use only a free demo-tier key here; a
> paid key must stay behind a server-side proxy. `.env` is git-ignored.

```bash
npm run dev                      # dev server
npm run build                    # production bundle into dist/
npm run preview                  # serve the built bundle
```

```bash
npm test                         # node --test tests/
npm run lint                     # eslint, zero warnings tolerated
```

To deploy, publish the contents of `dist/` as a static site.
