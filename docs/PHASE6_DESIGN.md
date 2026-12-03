# Phase 6 design: staking and governance

Decided 2 Dec 2026. Built in two steps: 6a staking with rewards and a voting receipt, 6b governance on top of it.

## Why this route

PRM is a plain ERC-20 with a fixed supply and no vote tracking, so governance cannot read "voting power at a past moment" from it. Staking solves that: staked PRM is held in a contract that mints a voting receipt (sPRM, OpenZeppelin `ERC20Votes`) which records voting power over time. Rewards make staking worth doing and are the first thing governance can later control. Off-chain voting was rejected because it is not on-chain governance. Staking without a receipt was rejected because voting would need a second, larger rebuild.

## 6a: PrimusStaking (built, tested, not deployed)

`contracts/PrimusStaking.sol` is both the staking pool and the sPRM token.

| Rule | Value |
|------|-------|
| Staking | `stake(account, amount)` pulls PRM from `account` (needs an approval) and mints sPRM 1:1 |
| Unstaking | `withdraw(account, amount)` burns sPRM and returns PRM. No lock period. `exit(account)` withdraws everything and claims the reward |
| Rewards | Paid in PRM, streamed per second to everyone staked, in proportion to their stake. `getReward(account)` claims |
| Funding | Only the owner. `notifyRewardAmount(amount)` pulls the PRM from the owner and streams it over `rewardsDuration` |
| Reward pool (planned) | 50,000 PRM (5% of supply) over 90 days, about 555 PRM per day. Change before deploying if you prefer |
| sPRM | Not transferable. Voting power counts from the first stake, delegated to yourself unless you delegate to someone else. Votes use a timestamp clock |
| Owner | The deployer at first. Ownership moves to the governor in 6b |
| Explicit `account` | Like the airdrop and mint contracts, every action takes the account, so it works when a wallet routes the transaction through another contract |

### Who may act for an account

The caller must be the account itself, or the account must have started the transaction (`tx.origin`). This lets wallets that forward transactions work, and stops strangers from staking, unstaking or claiming for someone else. What it protects can only ever move the account's own PRM back to the account. The trade-off: a malicious contract that a user interacts with could force that user to unstake. It cannot take any PRM.

### Known limits (accepted, documented)

- Rewards for time when nobody is staked are not paid out. The owner should stake a small amount first (for example 1 PRM) before funding, so the pool is never empty.
- Do not send PRM to the contract directly. Only `stake` and `notifyRewardAmount` account for tokens, so anything else is stuck.
- The staking token is fixed in the constructor. A wrong address cannot be fixed. `npm run staking:check` verifies it before anything is staked.
- sPRM is not transferable, so staked positions cannot be sold or moved. To move a position, withdraw and stake again.
- Not audited. This is a practice project on a test network.

### Tests

`contracts-dev` has 25 tests (`cd contracts-dev && npm install && npm test`). They cover staking and unstaking, the authorisation rules (including a forwarding contract), the non-transferable receipt, delegation and vote history, reward maths for one and several stakers, late joiners, period end, rollover of a running period, solvency (the contract never owes more than it holds), and the owner-only controls. Three more load the app's own contract interface and reward projection (`src/utils/stakingAbi.js`, `stakingMath.js`) and check them against the compiled contract, so the app and the contract cannot drift apart unnoticed.

### Deploying (when the app side is ready)

1. In Remix, compile `PrimusStaking.sol` with Solidity 0.8.20 or newer and the Cancun EVM (OpenZeppelin 5.x needs it, and Sepolia supports it).
2. Deploy from the owner wallet with `prm_` = the PRM address from `src/constants.js` and `initialOwner` = the owner wallet. Copy the values, do not retype them.
3. `npm run staking:check -- <new address> <owner wallet>`. Every line must say PASS before anything else.
4. Stake 1 PRM from the owner wallet, so the pool is not empty.
5. Approve the staking contract for the reward amount and call `notifyRewardAmount`.
6. Set `STAKING_ADDRESS` in `src/constants.js` (the Stake page switches from "opens soon" to live as soon as it is set) and add it to `supabase/functions/_shared/chain.ts` (the history service reads both).

## 6a app page (built, waits for the address)

The Stake page (`#/stake`, sixth tab) shows your position (staked, pending rewards ticking every second, wallet balance, voting power and who it is delegated to), a stake and unstake form with Max and amount checks, claim and "unstake all and claim" buttons, and pool totals (total staked, your share, rewards per day, estimated yearly return, when the period ends). Staking asks for an approval of the exact amount first (not unlimited), then stakes. After the approval it checks the allowance really is recorded for the account, because a wallet that forwards transactions could record it for another address, and says so if not. Until `STAKING_ADDRESS` is set, the page says "Staking opens soon".

## 6b: governance (next)

- `PrimusGovernor` (OpenZeppelin Governor, counting simple, votes from sPRM, timestamp mode) and a `Treasury` that holds PRM and pays out only on a passed proposal.
- Staking ownership moves to the governor, so governance can fund rewards and change the duration.
- App: a Governance page with proposals, voting, delegation and your voting power.
- Parameters to choose then: voting delay, voting period, proposal threshold, quorum.
