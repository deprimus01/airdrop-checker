import { BrowserProvider, Contract, JsonRpcProvider } from "ethers";
import { SEPOLIA, TOKEN_ADDRESS, STAKING_ADDRESS } from "../constants";
import { STAKING_ABI, ERC20_ABI } from "./stakingAbi";

// Staking is live once STAKING_ADDRESS is set in constants.js
export const stakingEnabled = Boolean(STAKING_ADDRESS);

// Read-only connection, so the pool shows before a wallet is connected
const readProvider = new JsonRpcProvider(SEPOLIA.rpcUrls[0]);

// Everything the staking page shows. `account` can be null: then only the pool
// numbers are read and the wallet fields are null.
export async function getStakingData(account) {
  const staking = new Contract(STAKING_ADDRESS, STAKING_ABI, readProvider);
  const prm = new Contract(TOKEN_ADDRESS, ERC20_ABI, readProvider);

  const [totalStaked, rewardRate, periodFinish, rewardsDuration, block] = await Promise.all([
    staking.totalSupply(),
    staking.rewardRate(),
    staking.periodFinish(),
    staking.rewardsDuration(),
    readProvider.getBlock("latest"),
  ]);

  let wallet = { walletPrm: null, allowance: null, staked: null, pending: null, delegatee: null, votes: null };
  if (account) {
    const [position, walletPrm, allowance] = await Promise.all([
      staking.position(account),
      prm.balanceOf(account),
      prm.allowance(account, STAKING_ADDRESS),
    ]);
    wallet = {
      walletPrm,
      allowance,
      staked: position[0],
      pending: position[1],
      delegatee: position[2],
      votes: position[3],
    };
  }

  return { totalStaked, rewardRate, periodFinish, rewardsDuration, readAt: block.timestamp, ...wallet };
}

async function writer() {
  const provider = new BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  return {
    staking: new Contract(STAKING_ADDRESS, STAKING_ABI, signer),
    prm: new Contract(TOKEN_ADDRESS, ERC20_ABI, signer),
  };
}

// Simulate first, so a rejection shows its real reason without spending gas;
// then add a 30% gas buffer, send, and wait for it to be mined.
async function send(method, args, onSent) {
  await method.staticCall(...args);
  const estimate = await method.estimateGas(...args);
  const tx = await method(...args, { gasLimit: (estimate * 130n) / 100n });
  onSent?.(tx.hash);
  await tx.wait();
  return tx.hash;
}

// Approves exactly the amount being staked, not unlimited. Afterwards it checks
// the approval really is recorded for this account, which can fail if a wallet
// sends the approval from a different address than the one that will stake.
export async function approveStaking(account, amount, onSent) {
  const { prm } = await writer();
  const hash = await send(prm.approve, [STAKING_ADDRESS, amount], onSent);
  const allowance = await prm.allowance(account, STAKING_ADDRESS);
  if (allowance < amount) {
    throw Object.assign(new Error("The approval was not recorded for this account."), {
      code: "APPROVAL_MISSING",
    });
  }
  return hash;
}

export async function stakePrm(account, amount, onSent) {
  const { staking } = await writer();
  return send(staking.stake, [account, amount], onSent);
}

export async function unstakePrm(account, amount, onSent) {
  const { staking } = await writer();
  return send(staking.withdraw, [account, amount], onSent);
}

export async function claimStakingRewards(account, onSent) {
  const { staking } = await writer();
  return send(staking.getReward, [account], onSent);
}

export async function exitStaking(account, onSent) {
  const { staking } = await writer();
  return send(staking.exit, [account], onSent);
}
