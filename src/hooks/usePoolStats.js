import { useState, useEffect, useCallback } from "react";
import { getPoolState } from "../utils/poolStats";
import { historyEnabled, fetchPoolActivity } from "../utils/chainHistory";

// Pool numbers read from the chain, plus swap activity from the history
// service. Each part is null while loading, { failed: true } on error.
export function usePoolStats() {
  const [pool, setPool] = useState(null);
  const [activity, setActivity] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getPoolState()
      .then((s) => !cancelled && setPool(s))
      .catch(() => !cancelled && setPool({ failed: true }));
    if (historyEnabled) {
      fetchPoolActivity()
        .then((a) => !cancelled && setActivity(a))
        .catch(() => !cancelled && setActivity({ failed: true }));
    }
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const refresh = useCallback(() => {
    setPool(null);
    setActivity(null);
    setTick((k) => k + 1);
  }, []);

  const loading = pool === null || (historyEnabled && activity === null);
  return { pool, activity, activityEnabled: historyEnabled, loading, refresh };
}
