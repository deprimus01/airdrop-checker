// Five-arc style ring: one arc per task. Finished arcs draw in, the next one
// breathes. Shows "3/5" in the middle.
export default function ProgressRing({ done, total }) {
  const n = Math.max(total, 1);
  const C = 2 * Math.PI * 38;
  const seg = C / n - (n > 1 ? 5 : 0);

  return (
    <div
      className={`ring-progress${done >= n ? " full" : ""}`}
      role="img"
      aria-label={`${done} of ${n} done`}
    >
      <svg key={`${done}/${n}`} viewBox="0 0 100 100" style={{ "--c": C }}>
        <circle className="bgc" cx="50" cy="50" r="38" />
        {Array.from({ length: n }, (_, i) => (
          <circle
            key={i}
            className={`sg ${i < done ? "done" : i === done ? "cur" : ""}`}
            cx="50"
            cy="50"
            r="38"
            strokeDasharray={`${seg} ${C - seg}`}
            transform={`rotate(${(i * 360) / n + 2} 50 50)`}
            style={{ animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </svg>
      <div className="ring-mid">
        <div>
          <b>
            {done}/{n}
          </b>
          <small>DONE</small>
        </div>
      </div>
    </div>
  );
}
