import test from "node:test";
import assert from "node:assert/strict";
import { projectPending, rewardsPerDay, estimateApr, parseAmountInput } from "./stakingMath.js";

const E = (n) => BigInt(n) * 10n ** 18n;

test("parseAmountInput accepts plain, decimal and comma amounts", () => {
  assert.equal(parseAmountInput("100").value, E(100));
  assert.equal(parseAmountInput("1,250.5").value, E(1250) + 5n * 10n ** 17n);
  assert.equal(parseAmountInput(".5").value, 5n * 10n ** 17n);
  assert.equal(parseAmountInput("0.000000000000000001").value, 1n);
  assert.deepEqual(parseAmountInput(""), { value: null, error: null });
});

test("parseAmountInput explains what is wrong", () => {
  assert.match(parseAmountInput("abc").error, /number/);
  assert.match(parseAmountInput("1e5").error, /number/);
  assert.match(parseAmountInput("-5").error, /number/);
  assert.match(parseAmountInput(".").error, /number/);
  assert.match(parseAmountInput("0").error, /above zero/);
  assert.match(parseAmountInput("0.0").error, /above zero/);
  assert.match(parseAmountInput("1.0000000000000000001").error, /18 decimals/);
  assert.match(parseAmountInput("101", E(100)).error, /more than you have/);
  assert.equal(parseAmountInput("100", E(100)).value, E(100));
});

test("projectPending adds the stream since the last read and stops at the period end", () => {
  const base = { pending: E(10), staked: E(1000), totalStaked: E(4000), rewardRate: E(1000) / 86400n, periodFinish: 2_000_000, readAt: 1_000_000 };
  // One quarter of 1,000 PRM per day for one day
  const oneDay = projectPending({ ...base, now: 1_000_000 + 86400 });
  assert.ok(oneDay > E(259) && oneDay < E(261));
  // Past the end, no more than the remaining stream is added
  const capped = projectPending({ ...base, periodFinish: 1_000_000 + 86400, now: 1_000_000 + 10 * 86400 });
  assert.equal(capped, oneDay);
  // Nothing staked or no time passed changes nothing
  assert.equal(projectPending({ ...base, staked: 0n, now: 1_100_000 }), E(10));
  assert.equal(projectPending({ ...base, now: 999_999 }), E(10));
});

test("rewardsPerDay and estimateApr", () => {
  const rate = E(90_000) / (90n * 86400n);
  assert.ok(rewardsPerDay(rate) > E(999) && rewardsPerDay(rate) <= E(1000));

  // 1,000 PRM a day on 365,000 staked is 100 percent a year
  const apr = estimateApr({ rewardRate: E(1000) / 86400n, totalStaked: E(365_000), periodFinish: 100, now: 50 });
  assert.ok(apr > 99.9 && apr <= 100);

  assert.equal(estimateApr({ rewardRate: rate, totalStaked: 0n, periodFinish: 100, now: 50 }), null);
  assert.equal(estimateApr({ rewardRate: rate, totalStaked: E(1), periodFinish: 40, now: 50 }), null);
  assert.equal(estimateApr({ rewardRate: 0n, totalStaked: E(1), periodFinish: 100, now: 50 }), null);
});
