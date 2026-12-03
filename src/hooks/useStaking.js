import { useState, useEffect, useCallback } from "react";
import { stakingEnabled, getStakingData } from "../utils/staking";
import { projectPending } from "../utils/stakingMath";

// Pool numbers and the connected wallet's position, refreshed every 20 seconds
// and on demand. { data, ready, failed, refresh }. `data` is null until loaded.
export function useStaking(account) {
  const key = account ?? "";
  const [state, setState] = useState({ key: null, data: null, failed: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!stakingEnabled) return;
    let cancelled = false;

    function load() {
      getStakingData(account)
        .then((data) => !cancelled && setState({ key, data, failed: false }))
        .catch(() => !cancelled && setState((s) => ({ ...s, key, failed: s.key !== key || !s.data })));
    }

    load();
    const timer = setInterval(load, 20000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [account, key, tick]);

  const refresh = useCallback(() => setTick((k) => k + 1), []);

  // Data read for another wallet does not count as loaded
  const ready = state.key === key && state.data !== null;
  return { data: ready ? state.data : null, ready, failed: state.failed && !ready, refresh };
}

// The pending reward, ticking up every second between refreshes
export function usePendingNow(data) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const running = data && data.staked && data.staked > 0n && Number(data.periodFinish) > data.readAt;
    if (!running) return;
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, [data]);

  if (!data || data.pending === null) return null;
  return projectPending({
    pending: data.pending,
    staked: data.staked,
    totalStaked: data.totalStaked,
    rewardRate: data.rewardRate,
    periodFinish: data.periodFinish,
    readAt: data.readAt,
    now,
  });
}
