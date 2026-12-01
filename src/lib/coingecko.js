// Single access point for the CoinGecko REST API (v3).

const BASE_URL = 'https://api.coingecko.com/api/v3';

// Demo-tier API key, supplied at build time via `.env`.
const API_KEY = import.meta.env.VITE_COINGECKO_API_KEY;

// Coins requested in the single market-list call.
export const MARKET_PAGE_SIZE = 100;

function buildHeaders() {
  const headers = { accept: 'application/json' };
  if (API_KEY) {
    headers['x-cg-demo-api-key'] = API_KEY;
  }
  return headers;
}

// Performs a GET request and returns the parsed JSON body.
async function request(path, params = {}, signal) {
  const url = new URL(`${BASE_URL}${path}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });

  let response;
  try {
    response = await fetch(url, { method: 'GET', headers: buildHeaders(), signal });
  } catch (error) {
    // Re-thrown unchanged so callers can ignore deliberate cancellations.
    if (error.name === 'AbortError') {
      throw error;
    }
    throw new Error('Could not reach CoinGecko. Check your internet connection.');
  }

  if (response.status === 429) {
    throw new Error(
      'CoinGecko rate limit reached. Wait a minute and try again, or add an API key.'
    );
  }

  if (response.status === 404) {
    throw new Error('CoinGecko has no record of that coin.');
  }

  if (!response.ok) {
    throw new Error(`CoinGecko request failed (HTTP ${response.status}).`);
  }

  return response.json();
}

// Coins ordered by market capitalisation, priced in `currency`.
export async function getMarkets(currency, signal) {
  const data = await request(
    '/coins/markets',
    {
      vs_currency: currency,
      order: 'market_cap_desc',
      per_page: MARKET_PAGE_SIZE,
      page: 1,
      sparkline: true,
      price_change_percentage: '24h',
    },
    signal
  );

  // A non-array payload would crash the table when it maps over it.
  if (!Array.isArray(data)) {
    throw new Error('Unexpected response from CoinGecko while loading the market list.');
  }

  return data;
}

// Full profile and market data for a single coin.
export function getCoin(coinId, signal) {
  return request(
    `/coins/${encodeURIComponent(coinId)}`,
    {
      localization: false,
      tickers: false,
      community_data: false,
      developer_data: false,
    },
    signal
  );
}

// Historical price series used by the detail-page chart.
export function getMarketChart(coinId, currency, days = 10, signal) {
  return request(
    `/coins/${encodeURIComponent(coinId)}/market_chart`,
    {
      vs_currency: currency,
      days,
      // Daily granularity is only meaningful beyond a day.
      interval: days > 1 ? 'daily' : undefined,
    },
    signal
  );
}
