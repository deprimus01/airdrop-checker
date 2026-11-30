import { ArrowLeftRight, ExternalLink } from "lucide-react";
import { SEPOLIA } from "../constants";
import { formatAmount, timeAgo } from "../utils/format";
import { Card, Skeleton } from "./ui";

function swapTitle(swap) {
  if (swap.side === "buy") return `Bought ${formatAmount(swap.prm)} PRM`;
  if (swap.side === "sell") return `Sold ${formatAmount(swap.prm)} PRM`;
  return `Swapped ${formatAmount(swap.prm)} PRM`;
}

// The pool's latest swaps, from the history service
export default function RecentSwaps({ stats }) {
  const { activity, activityEnabled } = stats;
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

      {activity?.failed && <p className="nft-note">Swaps are unavailable right now.</p>}

      {activity && !activity.failed && activity.recent.length === 0 && (
        <p className="nft-note">No swaps yet. Be the first to trade PRM.</p>
      )}

      {activity && !activity.failed && activity.recent.length > 0 && (
        <div className="list">
          {activity.recent.slice(0, 6).map((swap) => (
            <div className="list-item" key={swap.hash}>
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
