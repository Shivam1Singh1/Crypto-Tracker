import { useId, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import './PriceChart.css';
import { axisDecimals, buildChartModel, nearestPointIndex } from '../../lib/chart';
import { formatCompactCurrency, formatCurrency } from '../../lib/format';

const WIDTH = 800;
const HEIGHT = 320;

// Price history chart, drawn directly as SVG.
const PriceChart = ({ prices, currencySymbol, withTime = false }) => {
  // `useId` keeps the gradient id unique across charts.
  const gradientId = useId();
  const [activeIndex, setActiveIndex] = useState(null);

  const model = useMemo(
    () => buildChartModel(prices, { width: WIDTH, height: HEIGHT, withTime }),
    [prices, withTime]
  );

  if (!model) {
    return <p className="chart-empty">No price history available for this range.</p>;
  }

  const { points, linePath, areaPath, yTicks, xTicks, plot, isPositive } = model;
  const stroke = isPositive ? 'var(--up)' : 'var(--down)';
  const active = activeIndex === null ? null : points[activeIndex];

  // One precision for every tick, so the axis reads as a single scale.
  const decimals = axisDecimals(yTicks.map((tick) => tick.value));
  const formatTick = (value) => {
    if (Math.abs(value) >= 1000) {
      return formatCompactCurrency(value, currencySymbol);
    }
    const number = value.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${currencySymbol}${number}`;
  };

  // Maps a pointer position onto the nearest data point.
  const handleMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) {
      return;
    }
    // Pointer pixels -> viewbox units.
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    setActiveIndex(nearestPointIndex(points, x));
  };

  return (
    <figure className="price-chart">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Price history, ${points.length} points, from ${formatCurrency(
          model.first,
          currencySymbol
        )} to ${formatCurrency(model.last, currencySymbol)}`}
        onMouseMove={handleMove}
        onMouseLeave={() => setActiveIndex(null)}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines, with their value on the left. */}
        {yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              className="chart-gridline"
              x1={plot.left}
              y1={tick.y}
              x2={plot.right}
              y2={tick.y}
            />
            <text className="chart-axis-label" x={plot.left - 12} y={tick.y + 4} textAnchor="end">
              {formatTick(tick.value)}
            </text>
          </g>
        ))}

        {xTicks.map((tick) => (
          <text
            key={tick.index}
            className="chart-axis-label"
            x={tick.x}
            y={plot.bottom + 22}
            textAnchor="middle"
          >
            {tick.label}
          </text>
        ))}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={stroke}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {active && (
          <g className="chart-marker">
            <line x1={active.x} y1={plot.top} x2={active.x} y2={plot.bottom} />
            <circle cx={active.x} cy={active.y} r="4.5" fill={stroke} />
          </g>
        )}

        {/* Capture area: tracks the pointer across the whole plot. */}
        <rect
          x={plot.left}
          y={plot.top}
          width={plot.width}
          height={plot.height}
          fill="transparent"
        />
      </svg>

      <figcaption className="chart-readout" aria-live="polite">
        {active ? (
          <>
            <span className="readout-price">
              {formatCurrency(active.value, currencySymbol)}
            </span>
            <span className="readout-date">
              {new Date(active.timestamp).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: withTime ? '2-digit' : undefined,
                minute: withTime ? '2-digit' : undefined,
              })}
            </span>
          </>
        ) : (
          <span className="readout-hint">Hover the chart for prices</span>
        )}
      </figcaption>
    </figure>
  );
};

PriceChart.propTypes = {
  prices: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.number)),
  currencySymbol: PropTypes.string.isRequired,
  withTime: PropTypes.bool,
};

export default PriceChart;
