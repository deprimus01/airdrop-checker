import { Gift, CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { Card, Pill, Skeleton } from "./ui";
import { SEPOLIA } from "../constants";

// The original launch airdrop: eligibility, then claim
export default function LaunchClaimCard({ status, result, claimed, claiming, txHash, onClaim }) {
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
      <div className="result">
        <div>
          <div className="amount num">{amount} PRM</div>
          <p className="label" style={{ marginTop: 6 }}>
            {claimed ? "Already in your wallet" : "Available to claim from the airdrop contract"}
          </p>
        </div>
      </div>

      {claimed ? (
        txHash && (
          <a
            className="tx-link"
            href={`${SEPOLIA.blockExplorerUrls[0]}/tx/${txHash}`}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={14} />
            View transaction
          </a>
        )
      ) : (
        <div className="claim-wrap">
          <button className="btn" onClick={onClaim} disabled={claiming}>
            {claiming ? (
              <>
                <Loader2 size={18} className="spin-icon" />
                Claiming…
              </>
            ) : (
              <>
                <Gift size={18} />
                Claim {amount} PRM
              </>
            )}
          </button>
        </div>
      )}
    </Card>
  );
}
