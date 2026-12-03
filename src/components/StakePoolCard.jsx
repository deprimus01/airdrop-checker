import { formatUnits } from "ethers";
import { BarChart3, Info, Clock, Layers, Vote } from "lucide-react";
import { Card, Stat, Skeleton } from "./ui";
import { estimateApr, rewardsPerDay } from "../utils/stakingMath";

const fmt = (wei, digits = 2) =>
  Number(formatUnits(wei, 18)).toLocaleString(undefined, { maximumFractionDigits: digits });

function endText(periodFinish, readAt) {
  const finish = Number(periodFinish);
  if (finish === 0) return "No reward period yet";
  const date = new Date(finish * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  return finish <= readAt ? `Ended ${date}` : `Ends ${date}`;
}

// Pool-wide numbers (public) and a short explanation
export default function StakePoolCard({ staking }) {
  const { data, ready, failed } = staking;
  const apr = ready ? estimateApr({ rewardRate: data.rewardRate, totalStaked: data.totalStaked, periodFinish: data.periodFinish, now: data.readAt }) : null;
  const share = ready && data.staked !== null && data.totalStaked > 0n ? (Number((data.staked * 10000n) / data.totalStaked) / 100).toFixed(2) : null;

  return (
    <div className="stack">
      <Card title="Pool" icon={BarChart3}>
        {failed && <p className="nft-note">The pool is unavailable right now. Try again in a moment.</p>}
        {!ready && !failed && (
          <div className="stat-grid">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={74} />
            ))}
          </div>
        )}
        {ready && (
          <>
            <div className="stat-grid">
              <Stat label="Total staked" value={`${fmt(data.totalStaked, 0)} PRM`} />
              <Stat label="Your share" value={share === null ? "–" : `${share}%`} />
              <Stat label="Rewards per day" value={`${fmt(rewardsPerDay(data.rewardRate), 0)} PRM`} hint="shared by all stakers" />
              <Stat label="Est. yearly return" value={apr === null ? "–" : `${apr.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`} hint="if nothing changes" />
            </div>
            <p className="label" style={{ marginTop: 12 }}>
              {endText(data.periodFinish, data.readAt)}
            </p>
          </>
        )}
      </Card>

      <Card title="How staking works" icon={Info}>
        <div className="list">
          <div className="list-item">
            <span className="ico brand"><Clock size={18} /></span>
            <span className="list-main">
              <div className="list-title">Rewards every second</div>
              <div className="list-sub">The reward pool streams to everyone staked, in proportion to their stake.</div>
            </span>
          </div>
          <div className="list-item">
            <span className="ico accent"><Layers size={18} /></span>
            <span className="list-main">
              <div className="list-title">No lock</div>
              <div className="list-sub">Unstake any time. You get 1 PRM back for each PRM you staked.</div>
            </span>
          </div>
          <div className="list-item">
            <span className="ico accent"><Vote size={18} /></span>
            <span className="list-main">
              <div className="list-title">Voting power</div>
              <div className="list-sub">Staking gives you sPRM, which cannot be transferred. It counts as votes for upcoming governance.</div>
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
