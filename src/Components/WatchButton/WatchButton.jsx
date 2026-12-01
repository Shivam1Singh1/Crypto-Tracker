import PropTypes from 'prop-types';
import './WatchButton.css';

// Star toggle that adds or removes a coin from the watchlist.
const WatchButton = ({ isWatched, onToggle, coinName, size = 'sm' }) => {
  const handleClick = (event) => {
    // The row is a link: without this, toggling would also navigate.
    event.preventDefault();
    event.stopPropagation();
    onToggle();
  };

  return (
    <button
      type="button"
      className={`watch-button watch-button--${size} ${isWatched ? 'is-watched' : ''}`}
      onClick={handleClick}
      aria-pressed={isWatched}
      title={isWatched ? `Remove ${coinName} from watchlist` : `Add ${coinName} to watchlist`}
      aria-label={
        isWatched ? `Remove ${coinName} from watchlist` : `Add ${coinName} to watchlist`
      }
    >
      {/* Filled or outlined star, so state is conveyed by shape as well as colour. */}
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M12 2.5l2.9 5.9 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.3l6.6-.9z"
          fill={isWatched ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
};

WatchButton.propTypes = {
  isWatched: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  coinName: PropTypes.string.isRequired,
  size: PropTypes.oneOf(['sm', 'lg']),
};

export default WatchButton;
