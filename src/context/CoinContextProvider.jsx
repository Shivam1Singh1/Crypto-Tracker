import { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { CoinContext, CURRENCIES, DEFAULT_CURRENCY } from './CoinContext';
import { getMarkets } from '../lib/coingecko';
import { readJson, writeJson, STORAGE_KEYS } from '../lib/storage';

// How often the market list silently refreshes, in milliseconds.
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

// Restores the stored currency, ignoring an unrecognised code.
function restoreCurrency() {
  const storedName = readJson(STORAGE_KEYS.currency, null);
  return CURRENCIES[storedName] ?? DEFAULT_CURRENCY;
}

// Restores the watchlist, discarding anything not a string array.
function restoreWatchlist() {
  const stored = readJson(STORAGE_KEYS.watchlist, []);
  if (!Array.isArray(stored)) {
    return [];
  }
  return stored.filter((id) => typeof id === 'string');
}

// Provides market data, currency and watchlist to the tree.
const CoinContextProvider = ({ children }) => {
  const [allCoin, setAllCoin] = useState([]);
  const [currency, setCurrency] = useState(restoreCurrency);
  const [watchlist, setWatchlist] = useState(restoreWatchlist);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Loads the market list for the active currency.
  const fetchAllCoin = useCallback(
    async (signal, isBackground = false) => {
      if (!isBackground) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const data = await getMarkets(currency.name, signal);
        setAllCoin(data);
        setLastUpdated(new Date());
      } catch (err) {
        // Cancelled means a newer request is in flight; show its result.
        if (err.name === 'AbortError') {
          return;
        }
        setError(err.message);
        // A failed refresh keeps the old prices: better than an empty table.
        if (!isBackground) {
          setAllCoin([]);
        }
      } finally {
        if (!signal?.aborted && !isBackground) {
          setIsLoading(false);
        }
      }
    },
    [currency.name]
  );

  useEffect(() => {
    // Aborting stops a slow earlier response overwriting a newer one.
    const controller = new AbortController();
    fetchAllCoin(controller.signal);
    return () => controller.abort();
  }, [fetchAllCoin]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setInterval(() => {
      fetchAllCoin(controller.signal, true);
    }, REFRESH_INTERVAL_MS);

    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, [fetchAllCoin]);

  // Persisted so the choice survives a reload.
  useEffect(() => {
    writeJson(STORAGE_KEYS.currency, currency.name);
  }, [currency.name]);

  useEffect(() => {
    writeJson(STORAGE_KEYS.watchlist, watchlist);
  }, [watchlist]);

  // Retries the market list, for the error state's retry control.
  const refresh = useCallback(() => fetchAllCoin(), [fetchAllCoin]);

  // Adds or removes a coin from the watchlist.
  const toggleWatch = useCallback((coinId) => {
    setWatchlist((current) =>
      current.includes(coinId)
        ? current.filter((id) => id !== coinId)
        : [...current, coinId]
    );
  }, []);

  // Set form, so a row tests membership in constant time.
  const watchedIds = useMemo(() => new Set(watchlist), [watchlist]);

  const contextValue = useMemo(
    () => ({
      allCoin,
      currency,
      setCurrency,
      isLoading,
      error,
      lastUpdated,
      refresh,
      watchlist,
      watchedIds,
      toggleWatch,
    }),
    [
      allCoin,
      currency,
      isLoading,
      error,
      lastUpdated,
      refresh,
      watchlist,
      watchedIds,
      toggleWatch,
    ]
  );

  return <CoinContext.Provider value={contextValue}>{children}</CoinContext.Provider>;
};

CoinContextProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export default CoinContextProvider;
