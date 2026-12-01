import { useContext, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import './Home.css';
import { CoinContext } from '../../context/CoinContext';
import Sparkline from '../../Components/Sparkline/Sparkline';
import WatchButton from '../../Components/WatchButton/WatchButton';
import {
  formatCompactCurrency,
  formatCurrency,
  formatPercentage,
  formatTime,
} from '../../lib/format';
import { DEFAULT_SORT, SORT_COLUMNS, nextSortState, sortCoins } from '../../lib/sort';

// Rows shown per page.
const PAGE_SIZE = 10;

// Columns rendered as sortable headers, in display order.
const HEADERS = [
  { key: 'rank', label: '#', className: 'col-rank' },
  { key: 'name', label: 'Coin', className: 'col-name' },
  { key: 'price', label: 'Price', className: 'col-price' },
  { key: 'change', label: '24H %', className: 'col-change' },
  { key: null, label: '7D', className: 'col-trend' },
  { key: 'marketCap', label: 'Market Cap', className: 'col-cap' },
];

// Market list: searchable, sortable, paginated table of coins.
const Home = () => {
  const {
    allCoin,
    currency,
    isLoading,
    error,
    lastUpdated,
    refresh,
    watchedIds,
    toggleWatch,
  } = useContext(CoinContext);

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [watchlistOnly, setWatchlistOnly] = useState(false);

  // The visible rows are derived from the data rather than mirrored into state.
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return allCoin.filter((coin) => {
      if (watchlistOnly && !watchedIds.has(coin.id)) {
        return false;
      }
      if (!needle) {
        return true;
      }
      return (
        coin.name?.toLowerCase().includes(needle) ||
        coin.symbol?.toLowerCase().includes(needle)
      );
    });
  }, [allCoin, query, watchlistOnly, watchedIds]);

  const sorted = useMemo(
    () => sortCoins(filtered, sort.column, sort.direction),
    [filtered, sort]
  );

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  // Clamped, so clearing a filter cannot strand the table on a dead page.
  const currentPage = Math.min(page, pageCount);
  const visible = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handleSort = (column) => {
    if (!column) {
      return;
    }
    setSort((current) => nextSortState(current, column));
    setPage(1);
  };

  const handleSearch = (event) => {
    setQuery(event.target.value);
    setPage(1);
  };

  const toggleWatchlistOnly = () => {
    setWatchlistOnly((current) => !current);
    setPage(1);
  };

  // Arrow shown on the active sort column.
  const sortIndicator = (column) => {
    if (!column || sort.column !== column) {
      return null;
    }
    return (
      <span className="sort-arrow" aria-hidden="true">
        {sort.direction === 'asc' ? '▲' : '▼'}
      </span>
    );
  };

  const renderBody = () => {
    if (isLoading) {
      // Skeleton rows keep the table shape, so the layout does not jump.
      return (
        <div className="table-skeleton" aria-busy="true" aria-label="Loading market data">
          {Array.from({ length: PAGE_SIZE }, (_, index) => (
            <div className="skeleton-row" key={index}>
              <span className="skeleton-cell" />
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="table-message table-error" role="alert">
          <p>{error}</p>
          <button type="button" className="button-primary" onClick={refresh}>
            Try again
          </button>
        </div>
      );
    }

    if (visible.length === 0) {
      return (
        <p className="table-message">
          {watchlistOnly && !query
            ? 'Your watchlist is empty. Tap the star beside a coin to add it.'
            : `No coins match “${query}”.`}
        </p>
      );
    }

    return visible.map((coin) => {
      const change = coin.price_change_percentage_24h;
      const isUp = typeof change === 'number' && change >= 0;

      return (
        <div className="table-row" key={coin.id}>
          <WatchButton
            isWatched={watchedIds.has(coin.id)}
            onToggle={() => toggleWatch(coin.id)}
            coinName={coin.name}
          />
          <Link to={`/coin/${coin.id}`} className="row-link">
            <p className="col-rank">{coin.market_cap_rank ?? '—'}</p>
            <div className="col-name">
              <img src={coin.image} alt="" loading="lazy" />
              <span className="coin-label">
                <span className="coin-title">{coin.name}</span>
                <span className="coin-symbol">{coin.symbol?.toUpperCase()}</span>
              </span>
            </div>
            <p className="col-price">{formatCurrency(coin.current_price, currency.symbol)}</p>
            <p className={`col-change ${isUp ? 'up' : 'down'}`}>
              {formatPercentage(change)}
            </p>
            <div className="col-trend">
              <Sparkline
                values={coin.sparkline_in_7d?.price}
                isPositive={isUp}
                label={`${coin.name} seven day trend`}
              />
            </div>
            <p className="col-cap">
              {formatCompactCurrency(coin.market_cap, currency.symbol)}
            </p>
          </Link>
        </div>
      );
    });
  };

  return (
    <div className="home">
      <section className="hero">
        <h1>
          Track the crypto market <br />
          in one place
        </h1>
        <p>
          Live prices, 24-hour movement and seven-day trends for the largest
          cryptocurrencies, in your choice of currency.
        </p>

        <form className="search" onSubmit={(event) => event.preventDefault()} role="search">
          <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={handleSearch}
            placeholder="Search by name or symbol"
            aria-label="Search cryptocurrencies by name or symbol"
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </form>
      </section>

      <section className="crypto-table">
        <div className="table-toolbar">
          <div className="toolbar-left">
            <button
              type="button"
              className={`chip ${watchlistOnly ? 'is-active' : ''}`}
              onClick={toggleWatchlistOnly}
              aria-pressed={watchlistOnly}
            >
              ★ Watchlist
              {watchedIds.size > 0 && <span className="chip-count">{watchedIds.size}</span>}
            </button>
            <span className="result-count">
              {isLoading ? 'Loading…' : `${sorted.length} coins`}
            </span>
          </div>
          {lastUpdated && !isLoading && (
            <span className="updated-at">Updated {formatTime(lastUpdated)}</span>
          )}
        </div>

        <div className="table-head">
          <span className="head-spacer" aria-hidden="true" />
          <div className="row-link">
            {HEADERS.map(({ key, label, className }) => (
              <p className={className} key={label}>
                {key ? (
                  <button
                    type="button"
                    className={`sort-button ${sort.column === key ? 'is-active' : ''}`}
                    onClick={() => handleSort(key)}
                    aria-label={`Sort by ${SORT_COLUMNS[key].label}`}
                  >
                    {label}
                    {sortIndicator(key)}
                  </button>
                ) : (
                  label
                )}
              </p>
            ))}
          </div>
        </div>

        {renderBody()}

        {!isLoading && !error && sorted.length > PAGE_SIZE && (
          <nav className="pagination" aria-label="Market list pages">
            <button
              type="button"
              className="button-ghost"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <span className="page-status">
              Page {currentPage} of {pageCount}
            </span>
            <button
              type="button"
              className="button-ghost"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === pageCount}
            >
              Next
            </button>
          </nav>
        )}
      </section>
    </div>
  );
};

export default Home;
