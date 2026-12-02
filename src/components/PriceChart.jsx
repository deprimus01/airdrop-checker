import { useState, useRef, useEffect } from "react";
import { LineChart } from "lucide-react";
import { formatAmount } from "../utils/format";

const HEIGHT = 210;
const PAD = { left: 10, right: 10, top: 14, bottom: 28 };
const RANGES = [
  ["24h", 24 * 3600],
  ["7d", 7 * 24 * 3600],
  ["All", Infinity],
];

// Width of an element in pixels, kept up to date as it resizes, so the chart
// draws at its real size and its text stays readable on every screen
function useWidth(ref) {
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth || 600);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth || 600));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const shortDate = (t) =>
  new Date(t * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fullDate = (t) =>
  new Date(t * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

// An area chart of the PRM price (ETH per PRM) after each swap. The line draws
// itself in, touch or hover reads a point, and the buttons pick the time range.
// `points` is [{ t, ethPerPrm }], oldest first.
export default function PriceChart({ points }) {
  const ref = useRef(null);
  const width = useWidth(ref);
  const [hover, setHover] = useState(null);
  const [range, setRange] = useState("All");
  const [now] = useState(() => Date.now() / 1000);

  if (!points || points.length < 2) {
    return (
      <div className="chart-empty">
        <LineChart size={22} />
        <strong>No chart yet</strong>
        <span>The price chart appears once the pool has two or more swaps.</span>
      </div>
    );
  }

  const inRange = (window) => points.filter((p) => p.t >= now - window);
  const counts = RANGES.map(([, window]) => inRange(window).length);
  // A range with fewer than two swaps cannot draw a line, so fall back to All
  const rangeIndex = Math.max(
    0,
    RANGES.findIndex(([key]) => key === range),
  );
  const activeRange = counts[rangeIndex] >= 2 ? RANGES[rangeIndex][0] : "All";
  const shown = inRange(RANGES.find(([key]) => key === activeRange)[1]);

  const values = shown.map((p) => p.ethPerPrm);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max === min) {
    min *= 0.95;
    max *= 1.05;
  }
  const span = max - min;

  const innerW = width - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;

  const x = (i) => PAD.left + (i / (shown.length - 1)) * innerW;
  const y = (v) => PAD.top + (1 - (v - min) / span) * innerH;

  const line = shown
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.ethPerPrm).toFixed(1)}`)
    .join(" ");
  const baseline = HEIGHT - PAD.bottom;
  const area = `${line} L${x(shown.length - 1).toFixed(1)},${baseline} L${x(0).toFixed(1)},${baseline} Z`;
  const gridValues = [max, (max + min) / 2, min];

  function onMove(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left - PAD.left) / innerW;
    setHover(Math.max(0, Math.min(shown.length - 1, Math.round(ratio * (shown.length - 1)))));
  }

  const hoverIndex = hover !== null ? Math.min(hover, shown.length - 1) : null;
  const active = hoverIndex !== null ? shown[hoverIndex] : null;
  const last = shown[shown.length - 1];

  return (
    <div className="chart" ref={ref}>
      {active && (
        <div
          className="chart-tip"
          style={{ left: Math.max(70, Math.min(width - 70, x(hoverIndex))) }}
        >
          <strong>{formatAmount(active.ethPerPrm, 4)} ETH</strong>
          <span className="label">{fullDate(active.t)}</span>
        </div>
      )}

      <svg
        key={`${activeRange}-${shown.length}`}
        className="chart-draw"
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={`PRM price chart: ${shown.length} swaps, latest ${formatAmount(last.ethPerPrm, 4)} ETH per PRM`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="prm-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#19e68c" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#19e68c" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridValues.map((v, i) => (
          <g key={i}>
            <line
              x1={PAD.left}
              x2={width - PAD.right}
              y1={y(v)}
              y2={y(v)}
              style={{ stroke: "var(--border)" }}
              strokeDasharray="4 6"
            />
            <text x={PAD.left + 2} y={y(v) - 6} fill="#7c86a0" fontSize="11" fontFamily="var(--font-mono)">
              {v.toExponential(2)}
            </text>
          </g>
        ))}

        <path className="ch-area" d={area} fill="url(#prm-area)" />
        <path
          className="ch-line"
          d={line}
          pathLength="1"
          fill="none"
          stroke="#19e68c"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {shown.length <= 40 && (
          <g className="ch-dots">
            {shown.map((p, i) => (
              <circle key={i} cx={x(i)} cy={y(p.ethPerPrm)} r="3" style={{ fill: "var(--bg-2)" }} stroke="#19e68c" strokeWidth="1.5" />
            ))}
          </g>
        )}

        <circle className="ch-pulse" cx={x(shown.length - 1)} cy={y(last.ethPerPrm)} r="4.5" />
        <circle className="ch-ring" cx={x(shown.length - 1)} cy={y(last.ethPerPrm)} r="4.5" />

        <text x={PAD.left} y={HEIGHT - 8} fill="#7c86a0" fontSize="11">
          {shortDate(shown[0].t)}
        </text>
        <text x={width - PAD.right} y={HEIGHT - 8} fill="#7c86a0" fontSize="11" textAnchor="end">
          {shortDate(last.t)}
        </text>

        {active && (
          <g>
            <line
              x1={x(hoverIndex)}
              x2={x(hoverIndex)}
              y1={PAD.top}
              y2={baseline}
              style={{ stroke: "var(--text-2)" }}
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle cx={x(hoverIndex)} cy={y(active.ethPerPrm)} r="5.5" fill="#19e68c" style={{ stroke: "var(--bg)" }} strokeWidth="2" />
          </g>
        )}
      </svg>

      <div className="chart-range" role="group" aria-label="Chart range">
        {RANGES.map(([key], i) => (
          <button
            key={key}
            className={key === activeRange ? "on" : ""}
            disabled={counts[i] < 2}
            aria-pressed={key === activeRange}
            onClick={() => {
              setRange(key);
              setHover(null);
            }}
          >
            {key}
          </button>
        ))}
      </div>
    </div>
  );
}
