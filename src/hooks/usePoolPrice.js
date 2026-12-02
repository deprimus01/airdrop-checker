import { friendlyError } from "../utils/errors";
import { useState, useEffect, useCallback } from "react";
import { getPoolPrice } from "../utils/price";

// The live PRM price from the Uniswap v4 pool, refreshed every 20 seconds.
// { price: { ethPerPrm, prmPerEth } | null, loading, error, refresh }
export function usePoolPrice(intervalMs = 20000) {
  const [state, setState] = useState({ price: null, loading: true, error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    function load() {
      getPoolPrice()
        .then((price) => {
          if (!cancelled) setState({ price, loading: false, error: "" });
        })
        .catch((err) => {
          if (!cancelled) {
            setState((s) => ({ ...s, loading: false, error: friendlyError(err) }));
          }
        });
    }

    load();
    const timer = setInterval(load, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [tick, intervalMs]);

  const refresh = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    setTick((k) => k + 1);
  }, []);

  return { ...state, refresh };
}
