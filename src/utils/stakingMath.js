// Pure helpers for the staking page: no imports, so they are easy to test.
// Token amounts are bigint in wei (18 decimals), times are unix seconds.

const YEAR = 365n * 24n * 60n * 60n;

// What a wallet has earned by `now`, projected from what the chain reported at
// `readAt`. Used to tick the "pending rewards" number between refreshes.
export function projectPending({ pending, staked, totalStaked, rewardRate, periodFinish, readAt, now }) {
  if (!staked || !totalStaked) return pending;
  const end = Math.min(now, Number(periodFinish));
  const seconds = end > readAt ? BigInt(end - readAt) : 0n;
  return pending + (staked * rewardRate * seconds) / totalStaked;
}

// PRM streamed to all stakers per day
export function rewardsPerDay(rewardRate) {
  return rewardRate * 86400n;
}

// Rough yearly return in percent if the current rate and total stay the same,
// or null when there is nothing staked or no reward period is running.
export function estimateApr({ rewardRate, totalStaked, periodFinish, now }) {
  if (!totalStaked || Number(periodFinish) <= now || rewardRate === 0n) return null;
  const basisPoints = (rewardRate * YEAR * 10000n) / totalStaked;
  return Number(basisPoints) / 100;
}

// "12.5" to wei, with a message for anything that cannot be sent.
// max (bigint, optional) is the most the wallet can use for this action.
export function parseAmountInput(text, max) {
  const clean = String(text ?? "").trim().replace(/,/g, "");
  if (clean === "") return { value: null, error: null };
  if (!/^\d*\.?\d*$/.test(clean) || clean === ".") {
    return { value: null, error: "Enter a number." };
  }

  const [whole, fraction = ""] = clean.split(".");
  if (fraction.length > 18) return { value: null, error: "Use at most 18 decimals." };

  const value = BigInt(whole || "0") * 10n ** 18n + BigInt(fraction.padEnd(18, "0") || "0");
  if (value === 0n) return { value: null, error: "Enter an amount above zero." };
  if (max !== undefined && max !== null && value > max) {
    return { value: null, error: "That is more than you have." };
  }
  return { value, error: null };
}
