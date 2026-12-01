# Crypto Tracker

A React single-page application for tracking cryptocurrency prices. It lists
the highest-capitalisation coins in a sortable, searchable table with seven-day
trend lines, lets you keep a persistent watchlist, switch the display currency
between USD, EUR and INR, and open any coin for its market statistics and a
price chart over a range you choose.

All data comes from the public [CoinGecko API v3](https://www.coingecko.com/en/api).
There is no backend and no database — the browser talks to CoinGecko directly.

---

## Project overview

The application has two meaningful screens:

| Route | Screen | What it shows |
|---|---|---|
| `/` | Market list | Sortable, searchable, paginated table of the top 100 coins with seven-day sparklines |
| `/coin/:coinId` | Coin detail | Headline price and change, eight market statistics, and a price chart with a selectable range |
| `*` | Not found | Catch-all for unmatched URLs |

A single React context holds the market data, the selected currency and the
watchlist, so changing the currency in the navbar re-prices every screen from
one state change, and a star toggled on either screen is reflected on both.

---

## Problem statement

Cryptocurrency prices are spread across exchanges and quoted in currencies that
often aren't the one you think in. Checking a handful of coins usually means
visiting several sites, and most market data pages are dense with information
that is irrelevant if you only want to know what something costs and how it has
moved.

This project provides a deliberately small alternative: one page listing the
largest coins with their 24-hour movement, one page per coin with its recent
price history, and a currency switch that applies everywhere at once. It also
serves as a worked example of consuming a rate-limited third-party REST API
from the browser — including the loading, empty and failure states that such an
API makes unavoidable.

---

## Key features

- **Market list** — the top 100 coins by market capitalisation, paginated ten
  at a time, showing rank, price, 24-hour change and market cap.
- **Seven-day trend sparkline** on every row, drawn as a hand-built SVG path
  rather than through a charting library, and normalised to each coin's own
  range so trends are comparable regardless of price.
- **Sortable columns** — rank, name, price, 24-hour change and market cap.
  Each column opens in its natural direction, and coins missing a figure
  always collect at the end rather than filling the top of the table.
- **Live search** — filters by name or ticker as you type, across all 100
  loaded coins, with a clear button and an explicit "no matches" state.
- **Watchlist** — star any coin to pin it, filter the table to just your
  starred coins, and have the selection persist across reloads via
  `localStorage`.
- **Currency switching** — USD, EUR and INR, remembered between visits.
- **Day and night themes** — a two-palette light/dark scheme driven entirely
  by CSS custom properties. Follows the operating system on a first visit,
  remembers an explicit choice afterwards, and applies before first paint so
  the page never flashes the wrong palette.
- **Coin detail page** — price with 24-hour change, plus market cap, volume,
  24-hour high and low, all-time high, and circulating and max supply.
- **Selectable chart range** — 24 hours, 7, 30 or 90 days, or one year.
  Intraday ranges switch the axis to times so points stay distinguishable.
- **Automatic refresh** — prices reload every five minutes without blanking
  the table, and a failed refresh keeps the previous data on screen.
- **Loading, error and retry states** — skeleton rows while loading, and every
  network failure reported on screen with a retry control rather than only in
  the browser console. A failed chart does not take the page's figures with it.
- **Request cancellation** — superseded requests are aborted so a slow earlier
  response cannot overwrite newer data.
- **Accessible and responsive** — visible focus rings, `aria-pressed` toggles,
  labelled controls, a reduced-motion preference, and a layout that sheds
  columns in a deliberate order down to small screens.

---

## Technology stack

| Layer | Technology |
|---|---|
| UI framework | React 18 (`react`, `react-dom`) |
| Build tool | Vite 5 with `@vitejs/plugin-react` |
| Routing | `react-router-dom` 6 |
| State sharing | React Context API |
| Persistence | `localStorage` (watchlist, currency and theme) |
| Charting | Hand-built inline SVG — price chart and sparklines, no charting dependency |
| Prop validation | `prop-types` |
| Data source | CoinGecko API v3 (REST, via `fetch`) |
| Testing | Node's built-in test runner (`node:test`) — no test dependencies |
| Linting | ESLint with the `react`, `react-hooks` and `react-refresh` plugins |
| Styling | Plain CSS, one stylesheet per component |
| Language | JavaScript (ES2020+, JSX) |

---

## Project architecture

```
                  +---------------------------------+
                  |   CoinContextProvider           |
                  |   allCoin, currency, watchlist, |
                  |   isLoading, error, lastUpdated |
                  +----------------+----------------+
                                   |  context
            +----------------------+----------------------+
            |                      |                      |
       +----v----+           +-----v-----+          +-----v-----+
       | Navbar  |           |   Home    |          |   Coin    |
       | sets    |           |  sortable |          |  detail   |
       | currency|           |   table   |          |  + chart  |
       +---------+           +-----+-----+          +-----+-----+
                                   |                      |
                            +------v------+        +------v------+
                            |  Sparkline  |        | PriceChart  |
                            | WatchButton |        | WatchButton |
                            +-------------+        +-------------+

   every request --> src/lib/coingecko.js --> CoinGecko API v3
                     (key, base URL, errors)

   pure logic -----> src/lib/format.js   (display formatting, sparkline path)
                     src/lib/chart.js    (chart scales, ticks, paths)
                     src/lib/sort.js     (column ordering)
                     src/lib/storage.js  (localStorage, failure tolerant)
                     src/lib/theme.js    (day/night selection rules)

   theming --------> data-theme="light|dark" on <html>
                     every colour resolves through a CSS custom property
```

Five deliberate choices shape the code:

**Theming through tokens only.** Both palettes are declared once in
`src/index.css`, and every rule in every stylesheet references a variable
rather than a literal colour. Switching theme therefore sets one attribute on
`<html>` — no component re-renders for it, and no component contains a
conditional colour. A small inline script in `index.html` applies the stored
choice before first paint, so the page never flashes the wrong palette.

**A single API module.** `src/lib/coingecko.js` is the only place that calls
`fetch`. It owns the base URL, attaches the API key, converts HTTP error
statuses into thrown `Error`s with readable messages, and rejects a market-list
response that isn't an array. Components therefore either receive usable data
or catch an error — never a surprise error payload shaped like data.

**Context as the data layer.** `CoinContextProvider` holds the market list, the
selected currency and the watchlist, and exposes `isLoading`, `error`,
`lastUpdated` and `refresh` alongside them. Because the fetch is keyed on
`currency.name`, a currency change re-runs it automatically. The context
*definition* lives in a separate module from the *provider component*, because
a file exporting both a component and other values breaks fast refresh.

**One request, filtered locally.** The market list is fetched once as 100 coins
with their sparkline data, then sorted, searched and paginated client-side.
Browsing and filtering therefore cost no further requests, which matters on a
rate-limited free tier.

**Pure logic, separately testable.** `format.js`, `chart.js`, `sort.js` and
`storage.js` contain no React. The rules most likely to be wrong — missing
values, decimal places, axis ticks, sort order with gaps, unavailable storage —
are unit tested directly, without a DOM. The charts are drawn as plain SVG for
the same reason: the geometry is ordinary arithmetic that can be asserted on,
which a third-party chart library's internals cannot.

---

## Folder structure

```
Crypto-Tracker/
├── .env.example                 Template for local environment variables
├── .eslintrc.cjs                ESLint configuration
├── .github/
│   ├── ISSUE_TEMPLATE/          Bug report and feature request forms
│   ├── pull_request_template.md
│   └── workflows/ci.yml         Lint, test and build on push and PR
├── index.html                   Vite entry document
├── vite.config.js
├── public/
│   └── favicon.png
├── tests/
│   ├── chart.test.js            Chart scales, ticks and axis labelling
│   ├── format.test.js           Display formatting and sparkline geometry
│   ├── sort.test.js             Column ordering and sort-state transitions
│   ├── theme.test.js            Theme precedence and toggling
│   └── storage.test.js          localStorage persistence and its failure modes
└── src/
    ├── main.jsx                 Mounts <App> inside the router and provider
    ├── App.jsx                  Route definitions and page chrome
    ├── index.css                Design tokens, global styles, shared buttons
    ├── assets/                  Logo and icons
    ├── lib/
    │   ├── coingecko.js         All CoinGecko requests
    │   ├── chart.js             Pure price-chart geometry, scales and ticks
    │   ├── format.js            Pure display formatting and sparkline paths
    │   ├── sort.js              Pure market-table ordering
    │   ├── theme.js             Pure light/dark selection rules
    │   └── storage.js           Failure-tolerant localStorage wrapper
    ├── context/
    │   ├── CoinContext.js       Context definition and currency list
    │   └── CoinContextProvider.jsx  Market data, currency and watchlist state
    ├── Components/
    │   ├── Navbar/              Brand bar and currency selector
    │   ├── PriceChart/          Inline-SVG price chart with hover readout
    │   ├── Sparkline/           Inline-SVG seven-day trend line
    │   ├── ThemeToggle/         Day/night switch
    │   ├── WatchButton/         Watchlist star toggle
    │   └── Footer/
    └── pages/
        ├── Home/                Market table, search, sort, pagination
        ├── Coin/                Single-coin detail and chart ranges
        └── NotFound/            404 page
```

---

## Installation

Requires **Node.js 20 or newer**, because the test script uses Node's built-in
test runner. CI verifies the project against Node 20 and 22.

```bash
git clone <your-repository-url>
cd Crypto-Tracker
npm install
```

---

## Configuration and environment variables

| Variable | Required | Purpose |
|---|---|---|
| `VITE_COINGECKO_API_KEY` | No | CoinGecko demo API key, sent as the `x-cg-demo-api-key` header. Raises the rate limit. |

To set it:

```bash
cp .env.example .env
# then edit .env and paste your key
```

Create a free demo key at <https://www.coingecko.com/en/api/pricing>.

If the variable is absent the header is simply omitted, so the application
builds and runs without any configuration.

> **Security note.** Vite inlines every `VITE_*` variable into the JavaScript
> bundle, so this value is visible to anyone who opens the site. Only ever put
> a free demo-tier key here. A paid key must sit behind a server-side proxy
> that forwards requests on the browser's behalf.

`.env` is listed in `.gitignore` and must never be committed.

---

## Execution and usage

```bash
npm run dev       # Vite dev server with hot reload, http://localhost:5173
npm run build     # production bundle into dist/
npm run preview   # serve the built bundle locally
npm run lint      # ESLint, zero-warning policy
npm test          # unit tests
npm run test:watch
```

Once the dev server is running:

1. The home page loads the top 100 coins by market cap, ten per page.
2. Type a coin name or symbol to filter the table as you type; the **×** button
   clears the search.
3. Click a column header to sort by it; click the same header again to reverse.
4. Click the **★** beside a coin to add it to your watchlist, then use the
   **★ Watchlist** chip to show only starred coins. Both survive a reload.
5. Use the currency dropdown in the navbar to switch between USD, EUR and INR.
   Your choice is remembered.
6. Click any row to open that coin's detail page, where the **24H / 7D / 30D /
   90D / 1Y** buttons change the chart range.

Prices refresh automatically every five minutes; the navbar area shows when the
data was last updated.

An internet connection is required. CoinGecko's free tier is rate limited; when
the limit is hit, the application displays the limit message with a retry
button instead of failing silently.

---

## API documentation

This application consumes the CoinGecko API; it does not expose one of its own.
The three endpoints it calls, all wrapped in `src/lib/coingecko.js`:

### `getMarkets(currency, signal)`

```http
GET https://api.coingecko.com/api/v3/coins/markets
      ?vs_currency={currency}&order=market_cap_desc&per_page=100&page=1
      &sparkline=true&price_change_percentage=24h
```

Returns the array backing the market list. Fields used: `id`,
`market_cap_rank`, `image`, `name`, `symbol`, `current_price`,
`price_change_percentage_24h`, `market_cap`, `sparkline_in_7d.price`. Throws if
the response is not an array.

Called once per currency change. The sparkline series arrives in this same
response, so the trend column costs no extra request.

### `getCoin(coinId, signal)`

```http
GET https://api.coingecko.com/api/v3/coins/{coinId}
      ?localization=false&tickers=false&community_data=false&developer_data=false
```

Returns one coin's profile. Fields used: `id`, `name`, `symbol`, `image.large`,
`market_cap_rank`, and from `market_data`: `current_price`, `market_cap`,
`total_volume`, `high_24h`, `low_24h`, `ath` (each keyed by currency code),
plus `price_change_percentage_24h`, `circulating_supply` and `max_supply`.

The sub-documents this page does not use are switched off to keep the response
small. Because the profile carries every currency at once, switching currency
does not refetch it.

### `getMarketChart(coinId, currency, days = 10, signal)`

```http
GET https://api.coingecko.com/api/v3/coins/{coinId}/market_chart
      ?vs_currency={currency}&days={days}[&interval=daily]
```

Returns `{ prices: [[timestamp, price], ...] }`, which `toChartRows` converts
into the rows Google Charts expects. `interval=daily` is sent only when `days`
exceeds one; for the 24-hour range it is omitted so CoinGecko returns its finer
automatic granularity instead of a single point.

**Response handling**

| Status | Handling |
|---|---|
| `200` | Parsed and returned |
| `429` | Rate limit — surfaces a "wait a minute or add an API key" message |
| other non-2xx | Surfaces `CoinGecko request failed (HTTP <status>)` |
| network failure | Surfaces a connectivity message |
| aborted | Re-thrown as `AbortError` and ignored by callers |

---

## Database schema

Not applicable. The application has no database and no persistence layer — all
state is in-memory React state, refetched from CoinGecko on load.

---

## Dependencies

**Runtime**

| Package | Purpose |
|---|---|
| `react`, `react-dom` | UI rendering |
| `react-router-dom` | Client-side routing |
| `prop-types` | Runtime prop validation |

**Development**

| Package | Purpose |
|---|---|
| `vite`, `@vitejs/plugin-react` | Dev server and production build |
| `eslint` + `react`, `react-hooks`, `react-refresh` plugins | Linting |
| `@types/react`, `@types/react-dom` | Editor type hints |

Tests use Node's built-in runner, so there is no test-framework dependency.

---

## Testing

```bash
npm test
```

74 tests run on Node's built-in runner, with no test-framework dependency.
They cover the five React-free modules — the logic most likely to be wrong,
and the logic a DOM test would struggle to reach:

**`tests/format.test.js`**

- currency formatting: the symbol, thousands grouping, two fixed decimals at or
  above one unit, and extra places for sub-cent prices that would otherwise all
  round to the same figure;
- the dash fallback for `null`, `undefined`, `NaN` and `Infinity`, while still
  rendering a genuine `0`;
- compact abbreviation by magnitude (`$1.29T`, `$45.50B`), including negatives;
- signed percentages to two decimals, including the negative-rounding bias the
  old `Math.floor` approach had;
- chart rows: a guaranteed header row, tolerance of a missing or non-array
  `prices` field, and distinct labels for two points inside the same day;
- sparkline geometry: spanning the full box, normalising to the series' own
  range so a $4 coin and a $40,000 coin produce the same shape, and drawing a
  completely flat series without dividing by zero.

**`tests/sort.test.js`**

- numeric and alphabetical ordering in both directions;
- coins missing a figure collecting at the end *regardless of direction*, so
  reversing a sort never fills the top of the table with blanks;
- the input array never being mutated;
- direction flipping on re-click versus opening a new column in its natural
  direction.

**`tests/storage.test.js`**

- round-tripping a value, and returning the fallback for a missing key;
- surviving corrupt JSON, a storage object that throws on read, and a quota
  error on write — the private-browsing and blocked-storage cases that would
  otherwise crash the provider on startup;
- preserving a falsy stored value rather than mistaking it for absent.

To extend coverage to the components themselves, add a DOM environment
(`jsdom` with `@testing-library/react`); none is installed today.

---

## Error handling

Errors are handled in one place and surfaced in the UI rather than the console:

| Failure | Behaviour |
|---|---|
| Rate limit (HTTP 429) | Market list and coin page show the limit message with a **Try again** button |
| Other HTTP error | Shows the status code with a retry button |
| Network unreachable | Shows a connectivity message with a retry button |
| Market list isn't an array | Rejected in `getMarkets`, so the table never iterates an error payload |
| Missing per-currency figure | `formatCurrency` renders `—` instead of `undefined` or `$NaN` |
| Missing 24-hour change | `formatPercentage` renders `—` instead of `NaN` |
| Unknown coin id (HTTP 404) | Coin page shows "CoinGecko has no record of that coin" with a link back |
| Failed detail fetch | Coin page shows an error with retry and a link back to the market list |
| Failed chart fetch | Reported inside the chart panel only; the coin's figures stay on screen |
| Failed background refresh | Previous prices are kept — stale data beats an empty table |
| `localStorage` unavailable or corrupt | Watchlist and currency fall back to defaults; persistence is skipped silently |
| Sparkline with under two points | Renders a dash rather than an empty cell |
| Unmatched URL | 404 page |
| Superseded request | Aborted; its result and any error are discarded |

---

## Security considerations

- **No secrets in source.** The API key is read from
  `import.meta.env.VITE_COINGECKO_API_KEY`. `.env` is git-ignored and
  `.env.example` carries no value.
- **The key is public by nature.** Any `VITE_*` value is compiled into the
  client bundle. Treat the demo key as published; keep paid keys server-side.
- **Route parameters are encoded.** `coinId` passes through
  `encodeURIComponent` before being interpolated into a request path.
- **No injection surface.** There is no server, database or query construction.
- **No raw HTML rendering.** `dangerouslySetInnerHTML` is not used anywhere, so
  API strings cannot execute as markup.
- **Read-only.** The application only issues `GET` requests and holds no user
  accounts, credentials or sessions.
- **Stored data is non-sensitive.** The only persisted values are a list of
  coin ids and a currency code, both read back defensively: a corrupt or
  hostile `localStorage` value falls back to defaults rather than being trusted.
- **Dependency audit.** `npm audit` reports 4 remaining advisories, all
  requiring major version bumps (Vite 8, React Router 7) — see
  [Future improvements](#future-improvements).

---

## Future improvements

- **Resolve the remaining audit advisories** by upgrading to Vite 8 and React
  Router 7. Both are breaking changes and were deliberately left out of scope.
- **Component and integration tests** with `jsdom` and
  `@testing-library/react`, plus a mocked `fetch` to cover the loading, error
  and retry states end to end. The pure logic is covered; the components are
  not.
- **Reach beyond the first 100 coins.** The table paginates within a single
  100-coin response, so a coin ranked below 100 cannot be found. Fixing this
  properly means server-side paging and search, and more requests against a
  rate-limited tier.
- **Cache responses** in `sessionStorage` to reduce rate-limit pressure further.
- **A proxy backend** so a paid API key can be used without exposing it.
- **Announce table updates** through an ARIA live region, so a background price
  refresh is perceivable to screen reader users.
- **Watchlist portfolio view** — holdings per coin and a total valuation, which
  is the natural next step now that the watchlist persists.

---

## Contribution guidelines

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: branch from `main`, keep
`npm run lint` and `npm test` passing, and describe what you changed and why.

---

## License

No license file is present, so this project is **"all rights reserved"** by
default — others may read the code but have no granted right to use, modify or
distribute it. If you want it to be reusable, add a `LICENSE` file; MIT is the
usual choice for a portfolio project.
