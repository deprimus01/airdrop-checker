// The parts of PrimusStaking and PRM that the app uses. Kept free of imports so
// the contract tests can load this exact list and prove it matches the contract.

export const STAKING_ABI = [
  "function position(address account) view returns (uint256 staked, uint256 pending, address delegatee, uint256 votes)",
  "function totalSupply() view returns (uint256)",
  "function rewardRate() view returns (uint256)",
  "function periodFinish() view returns (uint256)",
  "function rewardsDuration() view returns (uint256)",
  "function stake(address account, uint256 amount)",
  "function withdraw(address account, uint256 amount)",
  "function getReward(address account)",
  "function exit(address account)",
  "error NotAuthorized()",
  "error ZeroAmount()",
  "error NonTransferable()",
  "error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)",
  "error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)",
];

export const ERC20_ABI = [
  "function balanceOf(address account) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
];
