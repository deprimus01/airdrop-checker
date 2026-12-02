import { useState } from "react";

// Compares the latest price with the one before it and reports the change, so
// the price row can flash green or red. It adjusts state while rendering, which
// is the React way to react to a changed value without an effect.
export function usePriceFlash(value) {
  const current = value == null ? null : Number(value);
  const [prev, setPrev] = useState(current);
  const [flash, setFlash] = useState(null);

  if (current !== prev) {
    setPrev(current);
    if (current != null && prev != null && prev !== 0) {
      const pct = ((current - prev) / prev) * 100;
      setFlash({ id: (flash?.id || 0) + 1, dir: pct > 0 ? "up" : "dn", pct: Math.abs(pct) });
    }
  }
  return flash;
}
