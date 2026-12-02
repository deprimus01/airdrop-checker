import { useState } from "react";
import { ArrowLeftRight, ExternalLink } from "lucide-react";
import { SEPOLIA } from "../constants";
import { formatAmount, timeAgo } from "../utils/format";
import { Card, Skeleton, ErrorNote } from "./ui";

function swapTitle(swap) {
  if (swap.side === "buy") return `Bought ${formatAmount(swap.prm)} PRM`;
  if (swap.side === "sell") return `Sold ${formatAmount(swap.prm)} PRM`;
  return `Swapped ${formatAmount(swap.prm)} PRM`;
}

// The pool's latest swaps, from the history service
export default function RecentSwaps({ stats }) {
  const { activity, activityEnabled } = stats;

  // Remember which swaps the previous load had, so swaps that arrive later
  // slide in. The very first load animates nothing.
  const [seen, setSeen] = useState({ source: null, prev: null, current: null });
  if (activity !== seen.source) {
    if (activity && !activity.failed) {
      setSeen({
        source: activity,
        prev: seen.current,
        current: new Set(activity.recent.map((s) => s.hash)),
      });
    } else {
      setSeen({ ...seen, source: activity });
    }
  }
  const isFresh = (hash) => Boolean(seen.prev) && !seen.prev.has(hash);

  if (!activityEnabled) return null;

  return (
    <Card title="Recent swaps" icon={ArrowLeftRight}>
      {activity === null && (
        <div className="list">
          {[0, 1, 2].map((i) => (
            <div className="list-item" key={i}>
              <Skeleton width={38} height={38} />
              <div className="list-main">
                <Skeleton width="50%" height={14} />
              </div>
            </div>
          ))}
        </div>
      )}

      {activity?.failed && (
        <ErrorNote onRetry={stats.refresh}>Swaps are unavailable right now.</ErrorNote>
      )}

      {activity && !activity.failed && activity.recent.length === 0 && (
        <p className="nft-note">No swaps yet. Be the first to trade PRM.</p>
      )}

      {activity && !activity.failed && activity.recent.length > 0 && (
        <div className="list">
          {activity.recent.slice(0, 6).map((swap) => (
            <div className={`list-item${isFresh(swap.hash) ? " fresh" : ""}`} key={swap.hash}>
              <span className={`ico ${swap.side === "sell" ? "accent" : "brand"}`}>
                <ArrowLeftRight size={18} />
              </span>
              <span className="list-main">
                <div className="list-title">{swapTitle(swap)}</div>
                <div className="list-sub">{timeAgo(swap.t)}</div>
              </span>
              <strong className="num">{formatAmount(swap.eth, 3)} ETH</strong>
              <a
                className="icon-btn"
                href={`${SEPOLIA.blockExplorerUrls[0]}/tx/${swap.hash}`}
                target="_blank"
                rel="noreferrer"
                aria-label="View transaction"
              >
                <ExternalLink size={15} />
              </a>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
