import PropTypes from 'prop-types';
import './Sparkline.css';
import { sparklinePath } from '../../lib/format';

const WIDTH = 100;
const HEIGHT = 28;

// A compact seven-day trend line for a market-table row.
const Sparkline = ({ values, isPositive = true, label }) => {
  const path = sparklinePath(values, WIDTH, HEIGHT);

  // Too few points to form a line — a dash reads better than empty space.
  if (!path) {
    return <span className="sparkline-empty">—</span>;
  }

  return (
    <svg
      className="sparkline"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label ?? 'Seven day price trend'}
    >
      <path
        d={path}
        fill="none"
        stroke={isPositive ? 'var(--up)' : 'var(--down)'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};

Sparkline.propTypes = {
  values: PropTypes.arrayOf(PropTypes.number),
  isPositive: PropTypes.bool,
  label: PropTypes.string,
};

export default Sparkline;
