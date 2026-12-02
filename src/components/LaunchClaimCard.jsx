import { Gift, CheckCircle2, ExternalLink, Share2 } from "lucide-react";
import { Card, Pill, Skeleton } from "./ui";
import TxSteps from "./TxSteps";
import { openShare } from "../utils/shareBus";
import { SEPOLIA } from "../constants";

// The original launch airdrop: eligibility, then claim
export default function LaunchClaimCard({
  status,
  result,
  claimed,
  claiming,
  txHash,
  stamped,
  account,
  tx,
  error,
  onClaim,
}) {
  const loading = status !== "done" || !result;

  if (loading) {
    return (
      <Card title="Launch airdrop" icon={Gift}>
        <Skeleton width={180} height={40} />
        <div style={{ height: 12 }} />
        <Skeleton width="60%" height={14} />
      </Card>
    );
  }

  if (!result.eligible) {
    return (
      <Card
        title="Launch airdrop"
        icon={Gift}
        action={<Pill tone="muted">Not eligible</Pill>}
      >
        <p className="nft-note">This wallet isn't on the launch allowlist.</p>
      </Card>
    );
  }

  const amount = Number(result.amount).toLocaleString();

  return (
    <Card
      title="Launch airdrop"
      icon={Gift}
      className={`ticket${claimed ? " done" : ""}${stamped && claimed ? " shake" : ""}`}
      action={
        claimed ? (
          <Pill tone="ok" icon={CheckCircle2}>
            Claimed
          </Pill>
        ) : (
          <Pill tone="warn">Ready to claim</Pill>
        )
      }
    >
      {stamped && claimed && <span className="ring" />}
      <div className="result">
        <div>
          <div className="amount num">{amount} PRM</div>
          <p className="label" style={{ marginTop: 6 }}>
            {claimed ? "Already in your wallet" : "Available to claim from the airdrop contract"}
          </p>
        </div>
        {stamped && claimed && <div className="stamp">CLAIMED</div>}
      </div>

      {claimed ? (
        <div className="claimed-actions">
          <button
            className="btn secondary sm"
            onClick={() => openShare({ amount: Number(result?.amount) || 0, account })}
          >
            <Share2 size={14} />
            Share
          </button>
          {txHash && (
            <a
              className="tx-link"
              href={`${SEPOLIA.blockExplorerUrls[0]}/tx/${txHash}`}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={14} />
              View transaction
            </a>
          )}
        </div>
      ) : (
        <div className="claim-wrap">
          {tx.phase || tx.failedAt ? (
            <TxSteps tx={tx} message={error} onRetry={onClaim} />
          ) : (
            <button className="btn" onClick={onClaim} disabled={claiming}>
              <Gift size={18} />
              Claim {amount} PRM
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
