import { useState, useEffect } from "react";
import { Check, X } from "lucide-react";
import { SEPOLIA } from "../constants";

function Elapsed() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <>{seconds}s</>;
}

// Three steps instead of a spinner: wallet, pending on-chain, done.
// "tx" comes from useTx(); "message" is shown if a step failed.
export default function TxSteps({ tx, message, onRetry }) {
  const failed = Boolean(tx.failedAt);
  const at = failed ? tx.failedAt : tx.phase;

  function stateOf(i) {
    if (at === "wallet") return i === 0 ? (failed ? "fail" : "active") : "wait";
    if (i === 0) return "done";
    if (i === 1) return failed ? "fail" : "active";
    return "wait";
  }

  const link = tx.hash ? (
    <a href={`${SEPOLIA.blockExplorerUrls[0]}/tx/${tx.hash}`} target="_blank" rel="noreferrer">
      {tx.hash.slice(0, 6)}…{tx.hash.slice(-4)} ↗
    </a>
  ) : null;

  const rows = [
    {
      label: "Confirm in your wallet",
      sub: stateOf(0) === "active" ? "Approve the request in your wallet" : stateOf(0) === "fail" ? message : null,
    },
    {
      label: "Pending on-chain",
      sub:
        stateOf(1) === "active" ? (
          <>
            {link} · <Elapsed />
          </>
        ) : stateOf(1) === "fail" ? (
          <>
            {message} {link}
          </>
        ) : null,
    },
    { label: "Done", sub: null },
  ];

  return (
    <div className="tx-steps" role="status" aria-live="polite">
      {rows.map((row, i) => {
        const state = stateOf(i);
        return (
          <div className={`tx-step ${state}`} key={row.label}>
            <div className="tx-dot">
              {state === "active" ? (
                <span className="tx-spin" />
              ) : state === "done" ? (
                <Check size={14} strokeWidth={3.2} />
              ) : state === "fail" ? (
                <X size={14} strokeWidth={3.2} />
              ) : (
                i + 1
              )}
            </div>
            <div>
              <b>{row.label}</b>
              {row.sub && <small>{row.sub}</small>}
            </div>
          </div>
        );
      })}
      {failed && onRetry && (
        <button className="btn nft-btn" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
