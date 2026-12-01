import { TrendingUp, RefreshCw, ArrowLeftRight } from "lucide-react";
import { UNISWAP_SWAP_URL } from "../constants";
import { formatAmount } from "../utils/format";
import { Card, Pill, Skeleton } from "./ui";
import PriceChart from "./PriceChart";

// Percent change from the first to the latest swap, or null
function changePercent(history) {
  if (!history || history.length < 2) return null;
  const first = history[0].ethPerPrm;
  const last = history[history.length - 1].ethPerPrm;
  return first ? ((last - first) / first) * 100 : null;
}

// The main card of the Trade page: live price, price chart and the swap button
export default function PriceHero({ priceState, stats }) {
  const { price, loading, error, refresh } = priceState;
  const { activity, activityEnabled } = stats;
  const change = activity && !activity.failed ? changePercent(activity.history) : null;

  return (
    <Card
      title="PRM / ETH"
      icon={TrendingUp}
      action={
        <button className="icon-btn" onClick={refresh} aria-label="Refresh price">
          <RefreshCw size={16} className={loading ? "spin-icon" : ""} />
        </button>
      }
    >
      {price ? (
        <>
          <div className="price-now">
            {formatAmount(price.ethPerPrm, 5)} <small>ETH per PRM</small>
          </div>
          <div className="row" style={{ justifyContent: "flex-start", marginTop: 8 }}>
            <span className="label">1 ETH = {formatAmount(price.prmPerEth, 5)} PRM</span>
            {change !== null && (
              <Pill tone={change >= 0 ? "ok" : "danger"}>
                {change >= 0 ? "+" : ""}
                {change.toFixed(1)}% since first swap
              </Pill>
            )}
          </div>
        </>
      ) : error ? (
        <p className="nft-note">The price is unavailable right now.</p>
      ) : (
        <>
          <Skeleton width="60%" height={36} />
          <div style={{ height: 8 }} />
          <Skeleton width="40%" height={14} />
        </>
      )}

      <div className="hero-actions" style={{ margin: "14px 0 6px" }}>
        <a className="btn" href={UNISWAP_SWAP_URL} target="_blank" rel="noreferrer">
          <ArrowLeftRight size={16} />
          Swap on Uniswap
        </a>
      </div>

      {!activityEnabled && (
        <div className="chart-empty">
          <span>Price history is not set up on this deployment.</span>
        </div>
      )}
      {activityEnabled && activity === null && (
        <div style={{ marginTop: 18 }}>
          <Skeleton height={210} />
        </div>
      )}
      {activityEnabled && activity?.failed && (
        <div className="chart-empty">
          <span>The chart is unavailable right now.</span>
        </div>
      )}
      {activityEnabled && activity && !activity.failed && <PriceChart points={activity.history} />}

      
    </Card>
  );
}
