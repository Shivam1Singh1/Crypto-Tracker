# Contributing

Thanks for your interest in improving Crypto Tracker.

## Getting set up

```bash
npm install
cp .env.example .env   # optional; the app runs without a key
npm run dev
```

## Before you open a pull request

Both of these must pass — CI runs them on every push and pull request:

```bash
npm run lint   # zero warnings allowed
npm test
npm run build  # must succeed
```

## Conventions

- **Components** live in `src/Components/<Name>/<Name>.jsx` with a matching
  `.css` file beside them. Create the stylesheet only if it has rules in it.
- **Pages** live in `src/pages/<Name>/`.
- **All CoinGecko requests** belong in `src/lib/coingecko.js`. Please don't call
  `fetch` directly from a component — keeping requests in one module is what
  makes the error handling and the API key consistent.
- **Pure display logic** belongs in `src/lib/format.js`, where it can be unit
  tested without a DOM.
- Validate props with `prop-types` on any component that takes them.
- Handle the loading and error states for anything that touches the network.
  Never leave a failure visible only in the console.

## Secrets

Never commit a `.env` file or hardcode an API key. Remember that anything
prefixed `VITE_` is inlined into the client bundle and is therefore public —
only free demo-tier keys are acceptable in this project.

## Commits and pull requests

- Branch from `main`.
- Write commit messages in the imperative mood ("Add retry button", not "Added").
- In the pull request, say what changed and why, and note anything you could not
  verify.

## Reporting bugs

Open an issue using the bug report template. Including the browser, the route,
and whether the CoinGecko request failed (visible in the Network tab) makes a
report much faster to act on.
