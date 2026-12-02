const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// Number whose digits roll into place like a counter. A new value remounts it,
// so the roll plays again. Pass text that is already formatted ("5,000.00").
export default function Odometer({ value }) {
  const text = String(value);
  return (
    <span className="odo" role="img" aria-label={text} key={text}>
      {Array.from(text).map((ch, i) =>
        /\d/.test(ch) ? (
          <span className="odo-dg" key={i} aria-hidden="true">
            <span className="odo-col" style={{ "--d": ch, "--i": i }}>
              {DIGITS.map((n) => (
                <i key={n}>{n}</i>
              ))}
            </span>
          </span>
        ) : (
          <span className="odo-sep" key={i} aria-hidden="true">
            {ch}
          </span>
        ),
      )}
    </span>
  );
}
