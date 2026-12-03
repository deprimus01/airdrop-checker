import { useState } from "react";
import { formatUnits } from "ethers";
import { Coins, Vote, Gift, Wallet as WalletIcon, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { Card, Stat, Skeleton } from "./ui";
import TxSteps from "./TxSteps";
import { useTx } from "../hooks/useTx";
import { usePendingNow } from "../hooks/useStaking";
import { parseAmountInput } from "../utils/stakingMath";
import {
  approveStaking,
  stakePrm,
  unstakePrm,
  claimStakingRewards,
  exitStaking,
} from "../utils/staking";
import { friendlyError } from "../utils/errors";
import { toast } from "../utils/toast";

const fmt = (wei, digits = 2) =>
  Number(formatUnits(wei, 18)).toLocaleString(undefined, { maximumFractionDigits: digits });

const short = (address) => `${address.slice(0, 6)}…${address.slice(-4)}`;

// Turns contract and wallet errors into a sentence a visitor can act on
function stakeError(err) {
  const name = err?.revert?.name;
  if (err?.code === "APPROVAL_MISSING") {
    return "Your wallet approved PRM, but the approval did not show up for this account. Try again, or turn off added protection for this site.";
  }
  if (name === "ERC20InsufficientAllowance") return "Approve PRM first, then stake.";
  if (name === "ERC20InsufficientBalance") return "That is more than you have.";
  if (name === "NotAuthorized") return "The staking contract did not accept this wallet. Try again from the account itself.";
  if (name === "ZeroAmount") return "Enter an amount above zero.";
  return friendlyError(err, "The transaction failed. Please try again.");
}

// Your position (staked, pending rewards, voting power) and the stake / unstake form
export default function StakePanel({ account, staking }) {
  const { data, ready, refresh } = staking;
  const pending = usePendingNow(data);
  const tx = useTx();
  const [mode, setMode] = useState("stake");
  const [text, setText] = useState("");
  const [step, setStep] = useState("");
  const [error, setError] = useState("");

  const max = ready ? (mode === "stake" ? data.walletPrm : data.staked) : null;
  const { value, error: inputError } = parseAmountInput(text, max);
  const needsApproval = mode === "stake" && value !== null && ready && data.allowance < value;
  const busy = tx.busy;

  async function run(action, success) {
    setError("");
    try {
      await action();
      tx.finish();
      setStep("");
      toast.ok(success);
      refresh();
    } catch (err) {
      tx.fail();
      setStep("");
      setError(stakeError(err));
    }
  }

  function submit() {
    if (value === null) return;
    const amount = fmt(value, 4);
    if (mode === "stake") {
      run(async () => {
        if (needsApproval) {
          setStep("Step 1 of 2: approve PRM");
          tx.start();
          await approveStaking(account, value, tx.sent);
          setStep("Step 2 of 2: stake");
        }
        tx.start();
        await stakePrm(account, value, tx.sent);
        setText("");
      }, `Staked ${amount} PRM`);
    } else {
      run(async () => {
        tx.start();
        await unstakePrm(account, value, tx.sent);
        setText("");
      }, `Unstaked ${amount} PRM`);
    }
  }

  const claim = () =>
    run(async () => {
      tx.start();
      await claimStakingRewards(account, tx.sent);
    }, "Rewards claimed");

  const exitAll = () =>
    run(async () => {
      tx.start();
      await exitStaking(account, tx.sent);
      setText("");
    }, "Unstaked everything and claimed rewards");

  const hasStake = ready && data.staked > 0n;
  const hasPending = pending !== null && pending > 0n;
  const delegatee =
    ready && data.delegatee && data.delegatee !== "0x0000000000000000000000000000000000000000"
      ? data.delegatee.toLowerCase() === account.toLowerCase()
        ? "yourself"
        : short(data.delegatee)
      : "nobody yet";

  return (
    <div className="stack">
      <Card title="Your position" icon={Coins}>
        {!ready ? (
          <div className="stat-grid">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={74} />
            ))}
          </div>
        ) : (
          <div className="stat-grid">
            <Stat label="Staked" value={`${fmt(data.staked)} PRM`} hint="earning rewards" />
            <Stat
              label="Pending rewards"
              value={`${pending === null ? "–" : fmt(pending, 4)} PRM`}
              hint="grows every second"
            />
            <Stat label="In your wallet" value={`${fmt(data.walletPrm)} PRM`} hint="available to stake" />
            <Stat label="Voting power" value={fmt(data.votes)} hint={`delegated to ${delegatee}`} />
          </div>
        )}
      </Card>

      <Card title="Stake or unstake" icon={Vote}>
        <div className="seg" role="tablist" aria-label="Stake or unstake">
          {[
            ["stake", "Stake", ArrowDownToLine],
            ["unstake", "Unstake", ArrowUpFromLine],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              role="tab"
              aria-selected={mode === id}
              className={mode === id ? "on" : ""}
              disabled={busy}
              onClick={() => {
                setMode(id);
                setText("");
                setError("");
              }}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        <div className={`field${inputError ? " bad" : ""}`}>
          <div className="field-top">
            <label htmlFor="stake-amount" className="label">
              {mode === "stake" ? "Amount to stake" : "Amount to unstake"}
            </label>
            <span className="label">
              {ready ? `${mode === "stake" ? "Wallet" : "Staked"}: ${fmt(max)} PRM` : ""}
            </span>
          </div>
          <div className="field-row">
            <input
              id="stake-amount"
              className="field-input num"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.0"
              value={text}
              disabled={busy || !ready}
              onChange={(e) => setText(e.target.value)}
            />
            <span className="field-unit">PRM</span>
            <button
              className="max-btn"
              disabled={busy || !ready || !max}
              onClick={() => setText(formatUnits(max, 18))}
            >
              Max
            </button>
          </div>
          {inputError && <div className="field-error">{inputError}</div>}
        </div>

        {tx.phase || tx.failedAt ? (
          <>
            {step && <p className="nft-note" style={{ marginBottom: 8 }}>{step}</p>}
            <TxSteps tx={tx} message={error} onRetry={submit} />
          </>
        ) : (
          <button className="btn" onClick={submit} disabled={value === null || !ready}>
            {mode === "stake" ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}
            {mode === "stake" ? (needsApproval ? "Approve and stake" : "Stake PRM") : "Unstake PRM"}
          </button>
        )}

        {error && !tx.failedAt && <div className="error">{error}</div>}

        {mode === "stake" && needsApproval && !busy && (
          <p className="nft-note reg-hint">
            Your wallet will ask twice: first to allow this exact amount, then to stake it.
          </p>
        )}

        <div className="stake-extra">
          <button className="btn secondary" disabled={busy || !hasPending} onClick={claim}>
            <Gift size={16} />
            Claim rewards
          </button>
          <button className="btn secondary" disabled={busy || !hasStake} onClick={exitAll}>
            <WalletIcon size={16} />
            Unstake all and claim
          </button>
        </div>
      </Card>
    </div>
  );
}
