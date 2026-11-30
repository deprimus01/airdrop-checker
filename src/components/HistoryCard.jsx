import { useState, useEffect } from "react";
import {
  History,
  Gift,
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
  BadgeCheck,
  ExternalLink,
} from "lucide-react";
import { SEPOLIA } from "../constants";
import { historyEnabled, fetchWalletHistory } from "../utils/chainHistory";
import { formatAmount, timeAgo, dayLabel } from "../utils/format";
import { Card, Skeleton } from "./ui";

// How each kind of activity is shown: icon, tone, sentence and amount sign
function describe(item) {
  const nft = `Genesis NFT #${item.tokenId}`;
  const badge = `Claimer badge #${item.tokenId}`;

  switch (item.kind) {
    case "airdrop":
      return { icon: Gift, tone: "brand", text: "Airdrop claim", sign: "+" };
    case "swap_buy":
      return { icon: ArrowLeftRight, tone: "brand", text: "Bought PRM", sign: "+" };
    case "swap_sell":
      return { icon: ArrowLeftRight, tone: "accent", text: "Sold PRM", sign: "−" };
    case "received":
      return { icon: ArrowDownLeft, tone: "brand", text: "Received PRM", sign: "+" };
    case "sent":
      return { icon: ArrowUpRight, tone: "accent", text: "Sent PRM", sign: "−" };
    case "nft_mint":
      return { icon: Sparkles, tone: "brand", text: `Minted ${nft}` };
    case "badge_mint":
      return { icon: BadgeCheck, tone: "brand", text: `Minted ${badge.toLowerCase()}` };
    case "nft_in":
      return { icon: ArrowDownLeft, tone: "brand", text: `Received ${nft}` };
    case "nft_out":
      return { icon: ArrowUpRight, tone: "accent", text: `Sent ${nft}` };
    case "badge_in":
      return { icon: ArrowDownLeft, tone: "brand", text: `Received ${badge.toLowerCase()}` };
    case "badge_out":
      return { icon: ArrowUpRight, tone: "accent", text: `Sent ${badge.toLowerCase()}` };
    default:
      return { icon: History, tone: "", text: "Activity" };
  }
}

// Recent PRM, NFT and badge activity of the connected wallet, grouped by day.
// It is read from the history service, so it needs that to be set up.
export default function HistoryCard({ account, limit = 30 }) {
  const [result, setResult] = useState(null); // { account, items } or { account, failed }

  useEffect(() => {
    if (!historyEnabled || !account) return;
    let cancelled = false;
    fetchWalletHistory(account)
      .then((items) => !cancelled && setResult({ account, items }))
      .catch(() => !cancelled && setResult({ account, failed: true }));
    return () => {
      cancelled = true;
    };
  }, [account]);

  if (!historyEnabled || !account) return null;

  // A result for a previous wallet counts as not loaded yet
  const ready = result && result.account === account;
  const items = ready && result.items ? result.items.slice(0, limit) : [];

  // Group consecutive items under their day
  const groups = [];
  for (const item of items) {
    const label = dayLabel(item.t);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }

  return (
    <Card title="Recent activity" icon={History}>
      {!ready && (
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

      {ready && result.failed && (
        <p className="nft-note">Activity is unavailable right now. Try again in a moment.</p>
      )}

      {ready && result.items && result.items.length === 0 && (
        <p className="nft-note">No PRM, NFT or badge activity yet.</p>
      )}

      {groups.map((group) => (
        <div key={group.label}>
          <div className="eyebrow day-label">{group.label}</div>
          <div className="list">
            {group.items.map((item) => {
              const { icon: Icon, tone, text, sign } = describe(item);
              return (
                <div
                  className="list-item"
                  key={`${item.hash}-${item.kind}-${item.tokenId ?? ""}`}
                >
                  <span className={`ico ${tone}`}>
                    <Icon size={18} />
                  </span>
                  <span className="list-main">
                    <div className="list-title">{text}</div>
                    <div className="list-sub">{timeAgo(item.t)}</div>
                  </span>
                  {item.amount !== undefined && (
                    <strong className={`num ${sign === "+" ? "amount-in" : ""}`}>
                      {sign}
                      {formatAmount(item.amount)} PRM
                    </strong>
                  )}
                  <a
                    className="icon-btn"
                    href={`${SEPOLIA.blockExplorerUrls[0]}/tx/${item.hash}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="View transaction"
                  >
                    <ExternalLink size={15} />
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </Card>
  );
}
