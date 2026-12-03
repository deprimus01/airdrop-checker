# Decision log

Each entry has the decision, the reason, and what to remember.

## 1. Testnet only, practice mode
Everything runs on Sepolia with test ETH. The goal is a portfolio piece that shows blockchain knowledge. Nothing is audited and the contracts must not be used with real funds as written.

## 2. PRM has a fixed supply
`PrimusToken` mints 1,000,000 PRM once and has no mint function. Anything that needs PRM (airdrop rounds, pool liquidity, future staking rewards) draws from that supply, which is why registration has a cap.

## 3. Merkle-proof airdrop
Only a Merkle root is stored on-chain, so the full list stays off-chain. The root is an immutable, so a changed list needs a new contract.

## 4. `claim` and `mint` take an explicit `account` argument
The first airdrop used `msg.sender`. With MetaMask "Added protection" on, the transaction was routed through a forwarding contract (`0xdb9B1e94...`), so `msg.sender` was the forwarder and the proof check failed. Passing the recipient explicitly fixes it. It is safe because tokens or NFTs only ever go to the address inside the proof. All later contracts follow this pattern.

## 5. Uniswap v4, full range, 0.25% fee
A full-range pool behaves like a classic constant-product pool, which is the clearest way to learn price formation. The initial price is set by the first deposit ratio. The app reads the price from StateView with `getSlot0(poolId)`.

## 6. Read-only data goes through a public RPC
`https://ethereum-sepolia-rpc.publicnode.com` is used for reads so the price and status work before a wallet is connected.

## 7. Transaction pattern
Simulate with `staticCall` (so a failure shows its real reason without spending gas), estimate gas, add a 30% buffer, send, wait. The buffer and simulation were added while debugging the protection issue and kept as good practice.

## 8. NFT design
Allowlist mint through a Merkle proof, free (gas only), one per wallet, max supply 100, transferable. Six samurai images, with token IDs cycling through six metadata files so there is no on-chain randomness to manipulate. The user supplied all artwork.

## 9. Soulbound badge
The badge proves a wallet claimed PRM, so it must not be transferable. Implemented by overriding OpenZeppelin v5's `_update` to revert whenever the token already has an owner. It checks `hasClaimed` on the current airdrop contract, so claims on older airdrop contracts do not count.

## 10. Token IDs are found with `ownerOf`, not event logs
The first version read `Minted` events from a deploy block. Public RPCs limit `eth_getLogs` ranges, and the lookup began failing as the chain advanced. The app now calls `ownerOf` for each minted token (a few calls at this supply). A transferred NFT will no longer show for the original minter, which is acceptable.

## 11. Badge image link
`badge.png` was missing from the Pinata images folder because the local file was named `bagde.png`. The badge image was uploaded as a single file and `badge.json` references it as `ipfs://<CID>` with no filename. `badgeURI_` must be `ipfs://<CID>`, never an `https://` gateway link and never `ipfs://https://...`.

## 12. Registration: Supabase with PostgreSQL, signature-based
Users sign a free message, so registration works with zero ETH. Chosen settings: round 1 opens 25 Nov 2026 00:00 UTC and closes 10 Dec 2026 23:59:59 UTC (UTC assumed), flat 5,000 PRM per wallet (changed from 10,000), cap 100 wallets (500,000 PRM). Window, amount and cap live in a `rounds` row and can be edited without redeploying.

## 13. Registration goes through Edge Functions only
The tables have row level security and no policies, so the browser can read and write nothing directly. The server rebuilds the signed message instead of parsing a client string. A database function locks the round row and does every check in one transaction, so concurrent requests cannot overfill the cap. The browser needs only `VITE_SUPABASE_URL`; no anon key and no secret key in the frontend.

## 14. Edge Functions deployed with the Supabase CLI
Kept in the repo and versioned in git. Deployed with `--no-verify-jwt` because they are public endpoints protected by the signature.

## 15. No wallet balance requirement for registration
Chosen by the user. The trade-off is that one person can register many wallets. The baseline stops fake addresses, replays and duplicates only. Add a rate limit or CAPTCHA if spam appears.

## 16. UI conventions
Lucide icons everywhere, no emojis. Dark theme. Cards for each feature.

## 17. Governance needs a design decision
`PrimusToken` is a plain ERC-20 without vote tracking. Options: a new token with voting support (new pool and airdrop), a wrapper token, or off-chain signed voting counted at a snapshot. Decide when Phase 6 starts.

## 18. MetaMask warning on the live site
MetaMask flags the free `primus-dapp.vercel.app` domain as unsafe (a false positive for a new site). Deferred by the user until the project is fully built. Options: report it to MetaMask support, and use a custom domain.

## 19. The launch airdrop stays; each round gets its own contract

The original airdrop contract and `merkle.json` stay as a separate "launch" claim. Each registration round gets a new `MerkleAirdrop` with its own root, shown as a separate "Round airdrop" card. Nothing already claimed breaks, and the contract needed no changes. Open point: the badge only checks the launch airdrop.

## 20. Round proofs are private and served by an Edge Function

`round_proofs` has row level security and no policies. The `round-claim` function returns only the requested wallet's own proof. This differs from the first plan in `PLAN.md` 3.8 (a public table), because a public table would expose the full list of registered wallets and would need an anon key in the browser, which breaks decision 13. Proofs are not secret in themselves, since the contract only pays the wallet a leaf was built for.

## 21. The export runs locally with the secret key in `.env.admin`

`scripts/exportRegistrations.js` is the only place the Supabase secret key is used outside the Edge Functions. The key lives in a local `.env.admin` (ignored by git), never in the repo, Vercel or the browser. The script is a dry run unless `--write` is passed, and it never edits the `rounds` row: after deploying the contract the owner edits `merkle_root`, `airdrop_address` and `status` by hand.

## 22. Verify a contract on-chain before funding it

A `MerkleAirdrop` stores its token address as an immutable, and its only recovery function (`withdrawRemaining`) calls that token. If the token address is wrong, nothing sent to the contract can ever be recovered. On 27 Nov 2026 a rehearsal contract was deployed with a mistyped PRM address (one letter, `E` instead of `F`), and 10,000 PRM sent to it is stuck. Rule: copy addresses from `src/constants.js` or from an on-chain read, never retype them from docs, and run `npm run round:check -- <address> <root>` before sending any PRM.

## 23. History and pool activity come from Etherscan through an Edge Function

Public RPCs limit log queries, so wallet history and swap history use the Etherscan V2 API. The browser never calls Etherscan: the `chain-history` Edge Function does, with the API key stored as a Supabase function secret (decision 13 and the no-secrets rule). Responses are cached for 30 seconds to save requests. If the key is missing or Etherscan refuses (for example a plan limit), the cards show "unavailable" and the rest of the app is unaffected. Wallet history uses the same event-log query as the pool view (Transfer events of PRM, the NFT and the badge, filtered on the wallet as an indexed topic). The first version used Etherscan's account token-transfer endpoints, which failed on the free plan for Sepolia in the first real test (28 Nov 2026), while the log query worked. The free plan also allows only 3 requests per second, and the wallet view needs 6, so the Etherscan client spaces requests 0.4 seconds apart and retries a rate-limit answer twice. A wallet history takes a few seconds to load for that reason.

## 24. Swap direction is read from the price move

For the pool's swap history, buy or sell is decided by whether a swap lowered or raised the pool price relative to the previous swap (starting from the pool's Initialize event), not from the signs of the event amounts. The sign convention of v4 swap amounts is easy to get backwards, while the price move follows directly from the pool maths. Amounts shown are magnitudes. Pool events are fetched by pool ID alone (an indexed topic) and filtered in the function, which avoids Etherscan's topic operator parameters.

## 25. Multi-page layout with hash routing

The single long page was replaced by five pages (Home, Claim, Collect, Trade, Activity) behind a top navigation on desktop and a bottom tab bar on phones. Routing uses the URL hash (`#/claim`) with a small hook instead of a router library, so it needs no new dependency and no Vercel rewrite rules, and links can be shared. Content was moved, not changed: wallet, claim, mint, registration and history logic are as before. Card content can still be moved between pages later without touching that logic.

## 26. Design system

One stylesheet (`src/index.css`) with CSS variables for colour, radius and fonts. PRM green is the main accent (primary buttons, positive states, the chart), indigo is the second accent (secondary actions, links, informational states), amber means warning and red means error. Typography: Space Grotesk for headings and big numbers, Inter for text, JetBrains Mono for addresses, all self-hosted so no third-party font request is made. The PRM logo is the brand mark in the header, the favicon and the balance card. The price chart is a hand-written SVG component (no chart library), so it adds no dependency.

## 27. Phase 6 route: staking with a voting receipt, then governance

Staking comes first, built as the foundation for governance: staking mints a non-transferable voting receipt (sPRM, ERC20Votes with a timestamp clock), so a governor can read voting power at past moments, which plain PRM cannot provide. Rewards are paid from a pool the owner funds in PRM. Full design, parameters and limits in `PHASE6_DESIGN.md`.

## 28. Tests for contracts run in a separate Hardhat folder

Contracts stay in `contracts/` so Remix can open them. `contracts-dev/` holds the Hardhat setup and tests, copies the contracts in before each run, and compiles with the `solc` npm package (JavaScript), so no compiler download is needed. It has its own `package.json`, so the app's dependencies are unaffected. A contract is tested here before it is deployed, because deployed contracts cannot be changed.

## 29. Round 1 now closes on 10 Dec 2026

On 3 Dec 2026 the close date moved from 25 Dec to 10 Dec 2026 (23:59:59 UTC) by editing `closes_at` on the Round 1 row. The date lives in the database, so no code change or redeploy was needed. The first migration still shows 25 Dec because it is a record of the original insert and was already applied. The Phase 6 reward pool (50,000 PRM over 90 days) is unchanged.

## 30. Staking page: exact approvals, and live only once the address is set

Staking asks for an approval of exactly the amount being staked, not an unlimited one, at the cost of a second wallet prompt on later stakes. The Stake page reads `STAKING_ADDRESS` from `src/constants.js` (an environment variable can override it for previews and tests); while it is empty the page says staking opens soon. This lets the page ship before the contract is deployed, and switches on with one value.

