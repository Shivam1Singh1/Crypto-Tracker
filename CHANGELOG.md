# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.0] - 2026-12-01

### Changed

- **The night theme is now "midnight slate".** The indigo-to-teal scheme was
  replaced with a near-neutral base (`#08080c`), so the interface recedes and
  the price data carries the colour. The violet accent lightened to `#8b5cf6`
  and is now shared with the day palette, which is what ties the two themes
  together. Gains and losses moved to `#34d399` / `#f87171`, and the star to
  amber `#fbbf24`.
- Body text is off-white (`#f4f4f6`) rather than pure white. Full-strength
  white on a near-black page glares and makes the type read heavier than it is.
- Panel shadows are two-layer — a tight contact shadow plus a wide ambient one.
  A single soft shadow reads as blur against a near-black background.
- **The navbar is sticky**, translucent over a backdrop blur, so it stays
  reachable down a long market list instead of scrolling away.
- Market table and chart panels sit on the same blurred, translucent surface,
  letting the page tint show through rather than sealing it behind a flat fill.
- Panel corners tightened from 16px to 14px.
- The day palette inherits every structural change (blur, shadow depth, sticky
  navbar, radius) with its own colour values.

## [1.3.0] - 2026-12-01

### Added

- **Day and night themes.** Two full palettes, switched by a sun/moon toggle
  in the navbar.
  - The night palette is the original indigo-to-teal scheme. The day palette
    mirrors it — the same hues inverted in lightness — so the two read as one
    product. Green, red, gold and the accent purple are all darkened for the
    light background, where the night values were too bright to read.
  - Theme selection follows the operating system on a first visit and
    remembers an explicit choice afterwards. A stored choice also stops the
    app from following later system changes, which would otherwise override
    a deliberate decision.
  - An inline script in `index.html` applies the stored theme before first
    paint, so the page never flashes the wrong palette. It also sets
    `color-scheme`, which themes native scrollbars and form controls that CSS
    variables cannot reach.
  - `src/lib/theme.js` holds the selection rules as pure functions, covered by
    11 new tests (63 → 74): stored choice beats system preference, a corrupt
    stored value is ignored, an unreadable `matchMedia` is distinct from
    "prefers light", and the toggle recovers from an unknown current value.
- `src/hooks/useTheme.js` and `src/Components/ThemeToggle/`.

### Fixed

- **The brand mark was invisible in the day theme.** `logo.png` is white
  artwork on transparency, so it disappeared against a pale page. A
  `--logo-filter` token darkens it in the light palette, avoiding a second
  image file.

### Changed

- **The page background is now a layered gradient in both themes** — violet,
  teal and rose glows over a base wash, anchored to the viewport. The first
  light palette was near-white and read as flat and unfinished; colour has to
  carry the design once the darkness is gone.
- Panels (market table, chart, statistics) carry a `--panel-shadow`, which is
  what lifts a white card off a light page.
- The hero headline is painted through a theme-aware gradient.
- Every remaining hardcoded colour moved into a theme token. Card, hairline,
  table-header, skeleton, select-option, link and chart-gridline colours were
  all literals in component stylesheets and would not have followed a theme
  switch.
- `.app` transitions its background and text colour, so switching themes fades
  rather than snaps.

## [1.2.0] - 2026-12-01

Chart and layout work, prompted by the detail page looking cramped.

### Fixed

- **The coin page was collapsing to a fraction of its width.** `.app` is a
  column flex container, and `.coin` centred itself with `margin: 0 auto`. A
  flex item with auto cross-axis margins does not stretch, so it shrank to
  fit-content — which cramped the chart and forced the eight-cell statistics
  grid into a single column. Both `.coin` and `.footer` now state `width: 100%`
  alongside their `max-width`.
- **The chart repeated an x-axis label.** A seven-day daily range returns eight
  points from CoinGecko, the last being the current price, so two fall on the
  same calendar date and the axis read "… Dec 1, Dec 1". Consecutive duplicate
  labels are now dropped.
- **Axis labels staggered across two rows** when they did not fit. Ticks are
  now sampled at a stride that leaves room for them.
- **Axis values were rounded inconsistently** — `0.11, 0.112, 0.114, 0.12`, the
  same scale written three ways. `axisDecimals` derives one precision from the
  tick step, giving `0.110 … 0.120`.
- **Tick bounds drifted from tick values.** `upper` was computed separately
  from the tick array and came out as `0.11800000000000001` against a final
  tick of `0.118`, putting the top gridline fractionally off the scale. The
  bounds are now taken from the ticks themselves.

### Changed

- **Replaced `react-google-charts` with a purpose-built SVG chart**
  (`src/Components/PriceChart`, geometry in `src/lib/chart.js`). The old chart
  rendered on an opaque white background inside the dark layout and fetched a
  script from `gstatic.com` at runtime. The replacement themes with the rest of
  the app, adds a gradient area fill and a hover crosshair with a price
  readout, and removes the project's heaviest dependency — the bundle drops
  from 198.2 kB to 189.0 kB, and the app no longer depends on an external host.
- Statistics cells are denser, wrap long figures inside their own column, and
  highlight on hover.
- **The statistics grid no longer strands empty cells.** `auto-fit` chose five
  columns for eight values, leaving two blanks on the last row — and because
  the grid's hairline colour was a *translucent* border token, those blanks let
  the page gradient through and showed up teal. The grid now uses fixed counts
  that divide eight exactly (4, then 2, then 1) over an opaque hairline colour.
  On the narrowest layout each row puts its label and value side by side rather
  than stacked, which keeps the panel from becoming very tall.
- The coin page is 1040px wide rather than 920px, giving the chart more room.

### Removed

- `react-google-charts`, and the `LineChart` component that wrapped it.

### Added

- `tests/chart.test.js` — 17 tests covering tick selection, scale mapping, path
  construction, duplicate-label suppression and hover hit-testing (46 → 63).

## [1.1.0] - 2026-12-01

Feature and interface work on top of the 1.0.0 renovation.

### Added

- **Watchlist.** Star any coin from the market table or its detail page, filter
  the table to starred coins only, and see the count in the navbar. Persisted
  in `localStorage` via a new failure-tolerant `src/lib/storage.js`, which
  degrades to defaults when storage is blocked, full or corrupt.
- **Sortable columns** — rank, name, price, 24-hour change and market cap, in
  a new pure `src/lib/sort.js`. Coins missing a figure sort to the end in both
  directions, so reversing a sort never fills the top of the table with blanks.
- **Pagination.** The market list now fetches 100 coins in one request and
  pages through them ten at a time, instead of discarding everything past the
  first ten.
- **Seven-day sparkline** on every row, drawn as a hand-built SVG path by
  `sparklinePath` and normalised to each coin's own range. The series comes
  from the existing market request, so it costs no extra call.
- **Selectable chart range** on the detail page: 24 hours, 7, 30, 90 days or a
  year. Intraday ranges label the axis with times, and omit `interval=daily`
  so CoinGecko returns finer granularity than a single point.
- **Four more detail statistics** — 24-hour volume, all-time high, circulating
  supply and max supply — presented as a stat grid.
- **Automatic refresh** every five minutes, which keeps the current table
  visible while it runs and retains the previous prices if it fails.
- **Live search** replacing submit-to-search, matching name or symbol, with a
  clear button.
- **Persisted currency**, remembered between visits.
- **Loading skeleton rows**, so the table keeps its shape instead of the layout
  jumping when data arrives.
- **Design tokens** in `index.css` for colour, radii and the table grid, plus
  shared `.button-primary` / `.button-ghost` styles.
- **Accessibility**: a global `:focus-visible` ring where there was none,
  `aria-pressed` on every toggle, labelled controls, an `aria-label` on each
  sparkline, and a `prefers-reduced-motion` guard.
- 36 new unit tests (10 → 46) across `format`, `sort` and `storage`.

### Fixed

- **Chart overflowed its container.** `.coin-chart` was 250px tall while the
  chart rendered at 400px; `.coin-info` carried a 200px top margin to
  compensate. The height is now shared between the component and its
  stylesheet via `CHART_HEIGHT`, and the margin hack is gone.
- **The chart rendered on a white background** inside a dark purple layout. It
  is now transparent, with themed axes, gridlines and crosshair, and a line
  coloured by direction.
- **`.spinner` used `place-self` where `place-items` was meant**, so the
  spinner was never actually centred in its container.
- **The search input was crushed to 100px** at narrow widths. The table now
  sheds columns in a deliberate order (sparkline, then rank and market cap)
  rather than hiding market cap at every small size.
- **A failed chart request replaced the whole page** with an error, discarding
  figures that were still perfectly usable. Chart errors are now scoped to the
  chart panel.
- **Switching currency refetched the coin profile unnecessarily.** The profile
  response already contains every currency, so only the chart is refetched —
  one request saved per currency change on the detail page.
- Market rows no longer nest a `<button>` inside an `<a>`, which was invalid
  and left the star unreachable by keyboard. The row is now a grid whose link
  spans the data columns, with the star as a sibling.
- Added an explicit HTTP 404 message, so an unknown coin id reports "CoinGecko
  has no record of that coin" rather than a bare status code.

### Changed

- Prices show two fixed decimals at or above one unit and extra places below
  it, so `$67,000.50` stays aligned in a column while a sub-cent coin no longer
  rounds to `$0.00`.
- Percentages now carry an explicit sign and a `%` (`+2.35%`), so direction is
  not conveyed by colour alone.
- Market cap and volume use compact notation (`$1.29T`).
- The context definition moved to `src/context/CoinContext.js`, separate from
  `CoinContextProvider.jsx`. A module exporting both a component and other
  values breaks Vite's fast refresh, which the previous combined file did.
- `getCoin` switches off the `tickers`, `community_data`, `developer_data` and
  localisation sub-documents, none of which this page renders.
- The footer credits CoinGecko as the data source.
- The navbar is driven by the shared `CURRENCIES` map rather than a hardcoded
  option list, and its `<select>` has a styled custom arrow.

## [1.0.0] - 2026-12-01

First documented release. This entry covers a repository-wide renovation of the
original single-commit prototype; application behaviour is otherwise unchanged.

### Security

- Removed the CoinGecko API key that was hardcoded in `CoinContext.jsx` and
  `Coin.jsx`. It is now read from `VITE_COINGECKO_API_KEY` and omitted entirely
  when unset. **The previously committed key remains in git history and must be
  revoked.**
- Added `.env`, `.env.local` and `.env.*.local` to `.gitignore`, plus an
  `.env.example` template that carries no value.
- Resolved 13 dependency advisories with `npm audit fix` (no major upgrades),
  including a high-severity XSS/open-redirect in `react-router-dom`
  (6.23.1 to 6.30.6). Vite moved 5.2.11 to 5.4.21. Advisories dropped from 18
  (1 critical, 13 high) to 5 (1 high, 4 moderate); the remainder need major
  version bumps and were left out of scope.
- `coinId` from the route is now passed through `encodeURIComponent` before
  being interpolated into a request path.

### Added

- `src/lib/coingecko.js` — the single module through which all CoinGecko
  requests pass, owning the base URL, the API key, and error translation.
- `src/lib/format.js` — pure formatting helpers for currency, percentages and
  chart rows.
- Loading, error and retry states on the market list and the coin detail page.
- A "no matches" state for searches that return nothing.
- `AbortController` cancellation, so a superseded request cannot overwrite newer
  data with a stale response.
- A 404 page and a catch-all route.
- `tests/format.test.js` — 10 unit tests on Node's built-in test runner, with
  `npm test` and `npm run test:watch` scripts and no new dependencies.
- `.github/workflows/ci.yml` running lint, tests and build on Node 20 and 22.
- `CONTRIBUTING.md`, `CHANGELOG.md`, issue templates and a pull request
  template.
- A real favicon, a page description and a `theme-color` meta tag.

### Changed

- Rewrote `README.md` from the stock Vite template into full project
  documentation.
- The market list now rejects a non-array API response instead of crashing when
  it tries to iterate a rate-limit error payload.
- Missing numeric fields render as an em dash rather than `undefined` or `$NaN`.
- Percentage changes use `toFixed(2)` instead of `Math.floor(x * 100) / 100`,
  which had biased negative values away from zero.
- Search now matches ticker symbols as well as names, and trims whitespace.
- The coin detail page issues its two requests concurrently via `Promise.all`
  instead of sequentially.
- `LineChart` derives its rows during render instead of mirroring them into
  state through an effect.
- The footer year is derived from the clock instead of being fixed at 2024.
- The currency selector is a controlled input driven by context, replacing a
  `switch` statement with a lookup table.
- Renamed the package from `crypto` to `crypto-tracker` and set version `1.0.0`.
  Aligned the page title with the project name.
- `npm run lint` now passes clean; it previously reported 13 errors and 2
  warnings.

### Removed

- The non-functional **Sign up** button, and the `/features`, `/pricing` and
  `/blog` navigation links, which pointed at routes that never existed and
  rendered a blank page.
- `nodemon` from `dependencies` — a server-side tool, unused by any script in
  this browser-only project.
- Two empty stylesheets, `LineChart.css` and `CoinContext.css`, and their
  imports.
- Redundant `React` imports left over from before the JSX runtime transform.
