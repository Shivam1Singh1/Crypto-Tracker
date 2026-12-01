import { useContext } from 'react';
import { Link } from 'react-router-dom';
import './Navbar.css';
import logo from '../../assets/logo.png';
import { CoinContext, CURRENCIES } from '../../context/CoinContext';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';

// Brand bar and display-currency selector.
const Navbar = () => {
  const { currency, setCurrency, watchedIds } = useContext(CoinContext);
  const { theme, toggleTheme } = useTheme();

  const currencyHandler = (event) => {
    // Falls back to USD if an unknown code ever reaches the handler.
    setCurrency(CURRENCIES[event.target.value] ?? CURRENCIES.usd);
  };

  return (
    <header className="navbar">
      <Link to="/" className="brand" aria-label="Crypto Tracker home">
        <img src={logo} alt="" className="logo" />
      </Link>

      <div className="nav-right">
        {watchedIds.size > 0 && (
          <span className="watch-summary" title="Coins on your watchlist">
            <span aria-hidden="true">★</span>
            {watchedIds.size}
            <span className="sr-only"> coins on your watchlist</span>
          </span>
        )}

        <ThemeToggle theme={theme} onToggle={toggleTheme} />

        <div className="currency-select">
          <select
            onChange={currencyHandler}
            value={currency.name}
            aria-label="Display currency"
          >
            {Object.values(CURRENCIES).map(({ name, label, symbol }) => (
              <option key={name} value={name}>
                {label} ({symbol})
              </option>
            ))}
          </select>
          <svg className="select-arrow" viewBox="0 0 12 8" aria-hidden="true">
            <path
              d="M1 1.5L6 6.5L11 1.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
