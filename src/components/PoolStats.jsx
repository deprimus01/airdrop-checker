import { BarChart3, RefreshCw } from "lucide-react";
import { formatAmount } from "../utils/format";
import { Card, Stat, Skeleton } from "./ui";

const compact = (value) =>
  Number(value).toLocaleString(undefined, { notation: "compact", maximumFractionDigits: 2 });

// Fee and liquidity are read from the chain; volume and swap counts come from
// the history service and are left out when it is not available.
export default function PoolStats({ stats }) {
  const { pool, activity, activityEnabled, loading, refresh } = stats;
  const hasActivity = activity && !activity.failed;

  return (
    <Card
      title="Pool stats"
      icon={BarChart3}
      action={
        <button className="icon-btn" onClick={refresh} disabled={loading} aria-label="Refresh pool stats">
          <RefreshCw size={16} className={loading ? "spin-icon" : ""} />
        </button>
      }
    >
      {pool === null && (
        <div className="stat-grid">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} height={74} />
          ))}
        </div>
      )}

      {pool?.failed && <p className="price-error nft-note">Could not load the pool.</p>}

      {pool && !pool.failed && (
        <div className="stat-grid">
          <Stat label="Fee" value={`${pool.feePercent}%`} hint="per swap" />
          <Stat label="Liquidity" value={compact(pool.liquidity)} hint="active range" />
          {hasActivity && (
            <>
              <Stat label="Volume 24 h" value={`${formatAmount(activity.last24h.volumeEth, 3)} ETH`} />
              <Stat label="Volume total" value={`${formatAmount(activity.volumeEth, 3)} ETH`} />
              <Stat label="Swaps 24 h" value={activity.last24h.swaps.toLocaleString()} />
              <Stat label="Swaps total" value={activity.swapCount.toLocaleString()} />
            </>
          )}
        </div>
      )}

      {activityEnabled && activity?.failed && (
        <p className="nft-note" style={{ marginTop: 12 }}>
          Volume and swap counts are unavailable right now.
        </p>
      )}
    </Card>
  );
}
