import { ErrorNote } from "./ui";
import { friendlyError } from "../utils/errors";
import { useState, useEffect } from "react";
import { celebrate } from "../utils/celebrate";
import { useTx } from "../hooks/useTx";
import TxSteps from "./TxSteps";
import { formatUnits } from "ethers";
import {
  Gift,
  CheckCircle2,
  ExternalLink,
  } from "lucide-react";
import { roundClaimEnabled, fetchRoundClaims } from "../utils/roundClaim";
import { hasClaimedAt, claimWithProof } from "../utils/airdrop";

function formatAmount(raw) {
  return Number(formatUnits(raw, 18)).toLocaleString();
}

// Claim cards for the registration rounds whose airdrop is live.
// `account` is the connected wallet. Renders nothing unless this wallet is in
// at least one live round.
export default function RoundClaimCard({ account }) {
  const [rounds, setRounds] = useState([]);
  const [claimedIds, setClaimedIds] = useState({}); // roundId -> true
  const [txHashes, setTxHashes] = useState({}); // roundId -> hash
  const [stepsId, setStepsId] = useState(null);
  const tx = useTx();
  const [reload, setReload] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!roundClaimEnabled || !account) return;
    let cancelled = false;

    async function load() {
      setLoaded(false);
      setError("");
      setTxHashes({});
      try {
        const all = await fetchRoundClaims(account);
        const mine = all.filter((r) => r.claim);
        const claimed = {};
        for (const r of mine) {
          claimed[r.id] = await hasClaimedAt(r.airdropAddress, account);
        }
        if (cancelled) return;
        setRounds(mine);
        setClaimedIds(claimed);
        setLoadFailed(false);
      } catch (err) {
        if (cancelled) return;
        setRounds([]);
        setLoadFailed(true);
        setError(friendlyError(err));
      }
      if (!cancelled) setLoaded(true);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [account, reload]);

  async function handleClaim(round) {
    setError("");
    setStepsId(round.id);
    tx.start();
    try {
      const hash = await claimWithProof(
        round.airdropAddress,
        account,
        round.claim.amount,
        round.claim.proof,
        tx.sent,
      );
      tx.finish();
      setTxHashes((prev) => ({ ...prev, [round.id]: hash }));
      celebrate.show({ amount: Number(round.claim.amount), account, txHash: hash });
      setClaimedIds((prev) => ({ ...prev, [round.id]: true }));
    } catch (err) {
      tx.fail();
      if (err.code === "ACTION_REJECTED" || err.info?.error?.code === 4001) {
        setError("You rejected the transaction.");
      } else if (err.revert?.name === "AlreadyClaimed") {
        setClaimedIds((prev) => ({ ...prev, [round.id]: true }));
        setError("This wallet has already claimed this round.");
      } else if (err.revert?.name === "InvalidProof") {
        setError("Invalid proof for this round. Please contact the project owner.");
      } else {
        setError(friendlyError(err));
      }
    }
    
  }

  if (!roundClaimEnabled || !account) return null;
  if (loaded && rounds.length === 0 && !error) return null;

  return (
    <div className="card reg-card">
      <div className="row">
        <span className="label nft-title">
          <Gift size={16} />
          Round airdrop
        </span>
      </div>

      {!loaded && <p className="nft-note">Checking your round claims…</p>}

      {rounds.map((round) => (
        <div className="reg-rows" key={round.id}>
          <div className="row">
            <span className="label">{round.name}</span>
            <strong>{formatAmount(round.claim.amount)} PRM</strong>
          </div>

          {claimedIds[round.id] ? (
            <div className="net ok reg-state">
              <CheckCircle2 size={16} />
              Claimed
              {txHashes[round.id] && (
                <a
                  className="tx-link"
                  href={`https://sepolia.etherscan.io/tx/${txHashes[round.id]}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={14} />
                  View transaction
                </a>
              )}
            </div>
          ) : (
            stepsId === round.id && (tx.phase || tx.failedAt) ? (
            <TxSteps tx={tx} message={error} onRetry={() => handleClaim(round)} />
          ) : (
            <button
              className="btn nft-btn"
              onClick={() => handleClaim(round)}
              disabled={tx.busy}
            >
              <Gift size={18} />
              Claim {formatAmount(round.claim.amount)} PRM
            </button>
          )
          )}
        </div>
      ))}

      {error && !tx.failedAt && (
        loadFailed ? (
          <ErrorNote onRetry={() => setReload((r) => r + 1)}>{error}</ErrorNote>
        ) : (
          <div className="error">{error}</div>
        )
      )}
    </div>
  );
}
