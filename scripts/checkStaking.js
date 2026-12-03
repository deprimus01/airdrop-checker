// Read-only sanity check for a deployed PrimusStaking contract. Run it BEFORE
// funding rewards or telling anyone to stake.
//
//   npm run staking:check -- <stakingAddress> [expectedOwner]
//
// The staking token (PRM) is fixed in the contract's constructor, so a wrong
// address cannot be fixed afterwards and would strand anything staked. This
// confirms it points at the real PRM, that sPRM looks right, and who the owner is.

import { Contract, JsonRpcProvider, getAddress, isAddress } from "ethers";
import { SEPOLIA, TOKEN_ADDRESS } from "../src/constants.js";

const [staking, expectedOwner] = process.argv.slice(2);
if (!staking || !isAddress(staking)) {
  console.error("Usage: npm run staking:check -- <stakingAddress> [expectedOwner]");
  process.exit(1);
}

const provider = new JsonRpcProvider(SEPOLIA.rpcUrls[0]);
const contract = new Contract(
  staking,
  [
    "function prm() view returns (address)",
    "function owner() view returns (address)",
    "function symbol() view returns (string)",
    "function name() view returns (string)",
    "function CLOCK_MODE() view returns (string)",
    "function rewardsDuration() view returns (uint256)",
    "function totalSupply() view returns (uint256)",
  ],
  provider,
);

let failed = false;
function report(ok, label, value) {
  if (!ok) failed = true;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}: ${value}`);
}

const prm = await contract.prm();
report(prm.toLowerCase() === TOKEN_ADDRESS.toLowerCase(), "prm() is the PRM address from constants.js", prm);

const code = await provider.getCode(prm);
report(code.length > 2, "the PRM address has contract code", `${(code.length - 2) / 2} bytes`);

report((await contract.symbol()) === "sPRM", "receipt token symbol is sPRM", await contract.symbol());
report((await contract.CLOCK_MODE()) === "mode=timestamp", "votes use the timestamp clock", await contract.CLOCK_MODE());

const owner = await contract.owner();
if (expectedOwner) {
  report(owner.toLowerCase() === expectedOwner.toLowerCase(), "owner() is the expected owner", owner);
} else {
  console.log(`INFO  owner(): ${owner} (pass the expected owner as a second argument to check it)`);
}
console.log(`INFO  rewardsDuration(): ${Number(await contract.rewardsDuration()) / 86400} days`);
console.log(`INFO  totalSupply() of sPRM: ${(await contract.totalSupply()).toString()}`);

if (failed) {
  console.log("\nDo NOT fund or use this contract. Redeploy it with the correct values.");
  process.exit(1);
}
console.log(`\nAll checks passed for ${getAddress(staking)}.`);
