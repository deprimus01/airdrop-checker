import { useState, useRef, useEffect } from "react";
import { LineChart } from "lucide-react";
import { formatAmount } from "../utils/format";

const HEIGHT = 210;
const PAD = { left: 10, right: 10, top: 14, bottom: 28 };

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

// An area chart of the PRM price (ETH per PRM) after each swap. Hover or touch
// to read a point. `points` is [{ t, ethPerPrm }], oldest first.
export default function PriceChart({ points }) {
  const ref = useRef(null);
  const width = useWidth(ref);
  const [hover, setHover] = useState(null);

  if (!points || points.length < 2) {
    return (
      <div className="chart-empty">
        <LineChart size={22} />
        <strong>No chart yet</strong>
        <span>The price chart appears once the pool has two or more swaps.</span>
      </div>
    );
  }

  const values = points.map((p) => p.ethPerPrm);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (max === min) {
    min *= 0.95;
    max *= 1.05;
  }
  const span = max - min;
  const innerW = width - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;

  const x = (i) => PAD.left + (i / (points.length - 1)) * innerW;
  const y = (v) => PAD.top + (1 - (v - min) / span) * innerH;

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.ethPerPrm).toFixed(1)}`).join(" ");
  const baseline = HEIGHT - PAD.bottom;
  const area = `${line} L${x(points.length - 1).toFixed(1)},${baseline} L${x(0).toFixed(1)},${baseline} Z`;
  const gridValues = [max, (max + min) / 2, min];

  function onMove(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left - PAD.left) / innerW;
    setHover(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))));
  }

  const active = hover !== null ? points[hover] : null;
  const last = points[points.length - 1];

  return (
    <div className="chart" ref={ref}>
      {active && (
        <div
          className="chart-tip"
          style={{ left: Math.max(70, Math.min(width - 70, x(hover))) }}
        >
          <strong>{formatAmount(active.ethPerPrm, 4)} ETH</strong>
          <span className="label">{fullDate(active.t)}</span>
        </div>
      )}

      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={`PRM price chart: ${points.length} swaps, latest ${formatAmount(last.ethPerPrm, 4)} ETH per PRM`}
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
              stroke="#1f2842"
              strokeDasharray="4 6"
            />
            <text x={PAD.left + 2} y={y(v) - 6} fill="#7c86a0" fontSize="11" fontFamily="var(--font-mono)">
              {v.toExponential(2)}
            </text>
          </g>
        ))}

        <path d={area} fill="url(#prm-area)" />
        <path d={line} fill="none" stroke="#19e68c" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

        {points.length <= 40 &&
          points.map((p, i) => (
            <circle key={i} cx={x(i)} cy={y(p.ethPerPrm)} r="3" fill="#0d111b" stroke="#19e68c" strokeWidth="1.5" />
          ))}

        <text x={PAD.left} y={HEIGHT - 8} fill="#7c86a0" fontSize="11">
          {shortDate(points[0].t)}
        </text>
        <text x={width - PAD.right} y={HEIGHT - 8} fill="#7c86a0" fontSize="11" textAnchor="end">
          {shortDate(last.t)}
        </text>

        {active && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={baseline} stroke="#7c8cff" strokeWidth="1" />
            <circle cx={x(hover)} cy={y(active.ethPerPrm)} r="5.5" fill="#19e68c" stroke="#090c13" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
}
