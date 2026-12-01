import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import './Coin.css';
import { CoinContext } from '../../context/CoinContext';
import PriceChart from '../../Components/PriceChart/PriceChart';
import WatchButton from '../../Components/WatchButton/WatchButton';
import { getCoin, getMarketChart } from '../../lib/coingecko';
import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercentage,
} from '../../lib/format';

// Selectable chart windows.
const RANGES = [
  { id: '24h', label: '24H', days: 1, intraday: true },
  { id: '7d', label: '7D', days: 7, intraday: false },
  { id: '30d', label: '30D', days: 30, intraday: false },
  { id: '90d', label: '90D', days: 90, intraday: false },
  { id: '1y', label: '1Y', days: 365, intraday: false },
];

const DEFAULT_RANGE = RANGES[1];

// Detail page: headline figures, a ranged price chart and statistics.
const Coin = () => {
  const { coinId } = useParams();
  const { currency, watchedIds, toggleWatch } = useContext(CoinContext);

  const [coinData, setCoinData] = useState(null);
  const [historicalData, setHistoricalData] = useState(null);
  const [range, setRange] = useState(DEFAULT_RANGE);
  const [isLoading, setIsLoading] = useState(true);
  const [isChartLoading, setIsChartLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chartError, setChartError] = useState(null);

  const loadProfile = useCallback(
    async (signal) => {
      setIsLoading(true);
      setError(null);

      try {
        setCoinData(await getCoin(coinId, signal));
      } catch (err) {
        // Cancelled means a newer request is in flight; show its result.
        if (err.name === 'AbortError') {
          return;
        }
        setError(err.message);
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [coinId]
  );

  const loadChart = useCallback(
    async (signal) => {
      setIsChartLoading(true);
      setChartError(null);

      try {
        setHistoricalData(await getMarketChart(coinId, currency.name, range.days, signal));
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        // Separate, so a failed chart does not hide the usable figures.
        setChartError(err.message);
      } finally {
        if (!signal?.aborted) {
          setIsChartLoading(false);
        }
      }
    },
    [coinId, currency.name, range.days]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProfile(controller.signal);
    return () => controller.abort();
  }, [loadProfile]);

  useEffect(() => {
    const controller = new AbortController();
    loadChart(controller.signal);
    return () => controller.abort();
  }, [loadChart]);

  if (isLoading) {
    return (
      <div className="spinner" role="status" aria-label="Loading coin data">
        <div className="spin"></div>
      </div>
    );
  }

  // Any failure used to leave the spinner turning forever.
  if (error || !coinData) {
    return (
      <div className="coin-error" role="alert">
        <p>{error ?? 'This coin could not be found.'}</p>
        <button type="button" className="button-primary" onClick={() => loadProfile()}>
          Try again
        </button>
        <Link to="/">Back to market list</Link>
      </div>
    );
  }

  const marketData = coinData.market_data ?? {};

  // Absent when CoinGecko does not price the coin in this currency.
  const priced = (field) => field?.[currency.name];

  const change24h = marketData.price_change_percentage_24h;
  const isUp = typeof change24h === 'number' && change24h >= 0;

  const stats = [
    { label: 'Market rank', value: coinData.market_cap_rank ?? '—' },
    {
      label: 'Market cap',
      value: formatCompactCurrency(priced(marketData.market_cap), currency.symbol),
    },
    {
      label: '24h volume',
      value: formatCompactCurrency(priced(marketData.total_volume), currency.symbol),
    },
    {
      label: '24h high',
      value: formatCurrency(priced(marketData.high_24h), currency.symbol),
    },
    {
      label: '24h low',
      value: formatCurrency(priced(marketData.low_24h), currency.symbol),
    },
    {
      label: 'All-time high',
      value: formatCurrency(priced(marketData.ath), currency.symbol),
    },
    {
      label: 'Circulating supply',
      value: formatNumber(marketData.circulating_supply),
    },
    {
      label: 'Max supply',
      value: marketData.max_supply ? formatNumber(marketData.max_supply) : 'Unlimited',
    },
  ];

  return (
    <div className="coin">
      <nav className="coin-breadcrumb">
        <Link to="/">← Market list</Link>
      </nav>

      <header className="coin-header">
        <img
          className="coin-logo"
          src={coinData.image?.large}
          alt={`${coinData.name} logo`}
        />
        <div className="coin-heading">
          <h1>
            {coinData.name}
            <span className="coin-ticker">{coinData.symbol?.toUpperCase()}</span>
          </h1>
          <div className="coin-price-row">
            <span className="coin-price">
              {formatCurrency(priced(marketData.current_price), currency.symbol)}
            </span>
            <span className={`coin-change ${isUp ? 'up' : 'down'}`}>
              {formatPercentage(change24h)}
            </span>
          </div>
        </div>
        <WatchButton
          isWatched={watchedIds.has(coinData.id)}
          onToggle={() => toggleWatch(coinData.id)}
          coinName={coinData.name}
          size="lg"
        />
      </header>

      <section className="chart-panel">
        <div className="range-picker" role="group" aria-label="Chart range">
          {RANGES.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`range-button ${range.id === option.id ? 'is-active' : ''}`}
              onClick={() => setRange(option)}
              aria-pressed={range.id === option.id}
            >
              {option.label}
            </button>
          ))}
        </div>

        {chartError ? (
          <div className="chart-error" role="alert">
            <p>{chartError}</p>
            <button type="button" className="button-ghost" onClick={() => loadChart()}>
              Retry chart
            </button>
          </div>
        ) : (
          <div className={`chart-surface ${isChartLoading ? 'is-loading' : ''}`}>
            <PriceChart
              prices={historicalData?.prices}
              currencySymbol={currency.symbol}
              withTime={range.intraday}
            />
          </div>
        )}
      </section>

      <section className="coin-stats">
        {stats.map((stat) => (
          <div className="stat" key={stat.label}>
            <span className="stat-label">{stat.label}</span>
            <span className="stat-value">{stat.value}</span>
          </div>
        ))}
      </section>
    </div>
  );
};

export default Coin;
