import PropTypes from 'prop-types';
import './ThemeToggle.css';
import { THEMES } from '../../lib/theme';

// Switches between the day and night palettes.
const ThemeToggle = ({ theme, onToggle }) => {
  const isDark = theme === THEMES.dark;
  const label = isDark ? 'Switch to day theme' : 'Switch to night theme';

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      title={label}
      aria-label={label}
      aria-pressed={isDark}
    >
      {isDark ? (
        // Sun: clicking a night-themed page returns to day.
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="4.4" fill="currentColor" />
          <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M12 2.4v2.4M12 19.2v2.4M2.4 12h2.4M19.2 12h2.4" />
            <path d="M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7" />
          </g>
        </svg>
      ) : (
        // Moon: clicking a day-themed page switches to night.
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="M20.4 14.6A8.6 8.6 0 019.4 3.6a8.6 8.6 0 1011 11z"
            fill="currentColor"
          />
        </svg>
      )}
    </button>
  );
};

ThemeToggle.propTypes = {
  theme: PropTypes.oneOf([THEMES.light, THEMES.dark]).isRequired,
  onToggle: PropTypes.func.isRequired,
};

export default ThemeToggle;
