// Render smoke test: draws every page in every wallet state on the server and
// checks that nothing throws and the key text is there. A render-time error is
// what turns the real app into a blank page, so this guards against that.
//
//   npm run test:render
//
// It only draws the first frame (effects and network calls do not run), so it
// proves the pages build, not that live data loads.

import { createServer } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import assert from "node:assert/strict";

// A browser-like window, enough for the first render
globalThis.window = {
  location: { hash: "" },
  addEventListener() {},
  removeEventListener() {},
  scrollTo() {},
};
globalThis.document = { addEventListener() {}, removeEventListener() {} };

const vite = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

const load = async (path) => (await vite.ssrLoadModule(path)).default;
const [Layout, HomePage, ClaimPage, CollectPage, TradePage, ActivityPage, PriceChart, StakePage, StakePanel, StakePoolCard] =
  await Promise.all([
    load("/src/components/Layout.jsx"),
    load("/src/pages/HomePage.jsx"),
    load("/src/pages/ClaimPage.jsx"),
    load("/src/pages/CollectPage.jsx"),
    load("/src/pages/TradePage.jsx"),
    load("/src/pages/ActivityPage.jsx"),
    load("/src/components/PriceChart.jsx"),
    load("/src/pages/StakePage.jsx"),
    load("/src/components/StakePanel.jsx"),
    load("/src/components/StakePoolCard.jsx"),
  ]);

const ACCOUNT = "0x71614ff0539d1bd9d6bc60926458626bfac6e39c";
const noop = () => {};
const base = { connect: noop, switchWallet: noop, disconnect: noop, switchToSepolia: noop };
const STATES = {
  "no wallet": { ...base, hasWallet: false, account: null, onSepolia: false },
  disconnected: { ...base, hasWallet: true, account: null, onSepolia: false },
  "wrong network": { ...base, hasWallet: true, account: ACCOUNT, onSepolia: false },
  connected: { ...base, hasWallet: true, account: ACCOUNT, onSepolia: true },
};
const tx = { phase: null, hash: "", failedAt: null, busy: false, start: noop, sent: noop, finish: noop, fail: noop };
const claim = { status: "done", result: { eligible: true, amount: 250 }, claimed: false, claiming: false, txHash: "", account: ACCOUNT, tx, claimTx: tx, onClaim: noop };

const PAGES = { home: HomePage, claim: ClaimPage, collect: CollectPage, trade: TradePage, stake: StakePage, activity: ActivityPage };

let drawn = 0;
for (const [stateName, wallet] of Object.entries(STATES)) {
  for (const [route, Page] of Object.entries(PAGES)) {
    const html = renderToString(
      createElement(Layout, { route, wallet, error: "", onDismissError: noop },
        createElement(Page, { wallet, claim })),
    );
    assert.ok(html.length > 500, `${route} page is empty for ${stateName}`);
    assert.ok(html.includes("Primus"), `${route} page has no header for ${stateName}`);
    drawn++;
  }
}

const draw = (route, state) =>
  renderToString(createElement(Layout, { route, wallet: STATES[state], error: "", onDismissError: noop },
    createElement(PAGES[route], { wallet: STATES[state], claim })));

// Key text in the right states
assert.ok(draw("home", "disconnected").includes("Connect wallet"));
assert.ok(draw("home", "no wallet").includes("Install MetaMask"));
assert.ok(draw("claim", "disconnected").includes("Connect a wallet to"));
assert.ok(draw("collect", "wrong network").includes("Switch to Sepolia"));
assert.ok(draw("trade", "disconnected").includes("Swap on Uniswap"));
assert.ok(draw("trade", "disconnected").includes("Add PRM"));
assert.ok(draw("activity", "connected").length > 500);

// The chart: empty state and a real chart
assert.ok(renderToString(createElement(PriceChart, { points: [] })).includes("No chart yet"));
const points = [0, 1, 2, 3, 4].map((i) => ({ t: 1_794_000_000 + i * 3600, ethPerPrm: 0.000001 + i * 1e-7 }));
const chart = renderToString(createElement(PriceChart, { points }));
assert.ok(chart.includes("<svg") && chart.includes("prm-area"), "chart did not draw");
// A flat price (all points equal) must not break the scale
const flat = renderToString(createElement(PriceChart, { points: points.map((p) => ({ ...p, ethPerPrm: 0.000001 })) }));
assert.ok(flat.includes("<svg"));

// The Stake page: "opens soon" until an address is set, the live page after
const live = Boolean(process.env.VITE_STAKING_ADDRESS);
assert.ok(draw("stake", "connected").includes(live ? "Stake or unstake" : "Staking opens soon"));
assert.ok(draw("stake", "disconnected").includes(live ? "Connect a wallet to" : "Staking opens soon"));
assert.ok(draw("home", "connected").includes("Stake"), "Stake is missing from the navigation");

// The staking panels with loaded data (the page itself only draws loading states on the server)
const E = (n) => BigInt(n) * 10n ** 18n;
const nowSec = Math.floor(Date.now() / 1000);
const stakeData = {
  totalStaked: E(5000), rewardRate: E(50_000) / (90n * 86400n), periodFinish: nowSec + 30 * 86400,
  rewardsDuration: 90n * 86400n, readAt: nowSec, walletPrm: E(1000), allowance: 0n,
  staked: E(100), pending: E(3), delegatee: ACCOUNT, votes: E(100),
};
const staking = { data: stakeData, ready: true, failed: false, refresh: noop };
const panel = renderToString(createElement(StakePanel, { account: ACCOUNT, staking }));
for (const text of ["Your position", "Pending rewards", "Stake PRM", "Unstake all and claim", "delegated to yourself"]) {
  assert.ok(panel.includes(text), `stake panel is missing: ${text}`);
}
const pool = renderToString(createElement(StakePoolCard, { staking }));
for (const text of ["Total staked", "Your share", "Rewards per day", "Est. yearly return", "How staking works"]) {
  assert.ok(pool.includes(text), `pool card is missing: ${text}`);
}
// Nothing staked yet: the empty pool must not divide by zero
const emptyPool = renderToString(createElement(StakePoolCard, { staking: { ...staking, data: { ...stakeData, totalStaked: 0n, staked: 0n, pending: 0n } } }));
assert.ok(emptyPool.includes("Total staked"));

// The whole app, first frame, with no wallet installed
const App = await load("/src/App.jsx");
assert.ok(renderToString(createElement(App)).includes("Primus"));

await vite.close();
console.log(`ok: ${drawn} page renders, chart and app checked`);
