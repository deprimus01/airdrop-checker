// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Votes} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * Stake PRM, earn PRM rewards, and get voting power.
 *
 * Staking mints sPRM 1:1 and unstaking burns it. sPRM is a voting receipt
 * (OpenZeppelin ERC20Votes): it cannot be transferred, and a staker's votes
 * count from the first stake, delegated to themselves unless they choose
 * someone else. Governance can later read these votes (timestamp clock).
 *
 * Rewards follow the well-known "staking rewards" model: the owner funds a
 * reward period, rewards stream per second to everyone staked, in proportion
 * to their stake. Reward tokens and staked tokens are both PRM and live in this
 * contract, so funding pulls the tokens in the same call, which keeps the
 * contract able to pay everything it has promised.
 *
 * Like MerkleAirdrop, every user action takes an explicit `account`, so it works
 * when a wallet routes the transaction through another contract (such as
 * MetaMask "Added protection"). To stop strangers from acting for someone else,
 * the caller must be the account itself or the account must have started the
 * transaction (see _authorize).
 *
 * Do not send PRM to this contract directly. Only stake() and
 * notifyRewardAmount() account for tokens; anything else is stuck.
 */
contract PrimusStaking is ERC20, ERC20Votes, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable prm;

    // Reward streaming state
    uint256 public rewardsDuration = 90 days;
    uint256 public periodFinish;
    uint256 public rewardRate; // PRM wei per second
    uint256 public lastUpdateTime;
    uint256 public rewardPerTokenStored;

    mapping(address => uint256) public userRewardPerTokenPaid;
    mapping(address => uint256) public rewards;

    event Staked(address indexed account, uint256 amount);
    event Withdrawn(address indexed account, uint256 amount);
    event RewardPaid(address indexed account, uint256 reward);
    event RewardAdded(uint256 reward, uint256 rewardRate, uint256 periodFinish);
    event RewardsDurationUpdated(uint256 newDuration);

    error ZeroAmount();
    error NotAuthorized();
    error NonTransferable();
    error PeriodNotFinished();
    error DurationTooShort();
    error RewardTooSmall();

    constructor(IERC20 prm_, address initialOwner)
        ERC20("Staked PRM", "sPRM")
        EIP712("Staked PRM", "1")
        Ownable(initialOwner)
    {
        prm = prm_;
    }

    // ---------------------------------------------------------------------
    // Views
    // ---------------------------------------------------------------------

    function lastTimeRewardApplicable() public view returns (uint256) {
        return block.timestamp < periodFinish ? block.timestamp : periodFinish;
    }

    function rewardPerToken() public view returns (uint256) {
        uint256 supply = totalSupply();
        if (supply == 0) return rewardPerTokenStored;
        return rewardPerTokenStored + ((lastTimeRewardApplicable() - lastUpdateTime) * rewardRate * 1e18) / supply;
    }

    function earned(address account) public view returns (uint256) {
        return (balanceOf(account) * (rewardPerToken() - userRewardPerTokenPaid[account])) / 1e18 + rewards[account];
    }

    // Everything the app needs about one wallet, in one call
    function position(address account)
        external
        view
        returns (uint256 staked, uint256 pending, address delegatee, uint256 votes)
    {
        return (balanceOf(account), earned(account), delegates(account), getVotes(account));
    }

    // ---------------------------------------------------------------------
    // Staking
    // ---------------------------------------------------------------------

    modifier updateReward(address account) {
        rewardPerTokenStored = rewardPerToken();
        lastUpdateTime = lastTimeRewardApplicable();
        if (account != address(0)) {
            rewards[account] = earned(account);
            userRewardPerTokenPaid[account] = rewardPerTokenStored;
        }
        _;
    }

    // Moves `amount` PRM from `account` (which must have approved this contract)
    // into the pool and mints the same amount of sPRM.
    function stake(address account, uint256 amount) external nonReentrant updateReward(account) {
        _authorize(account);
        if (amount == 0) revert ZeroAmount();

        prm.safeTransferFrom(account, address(this), amount);
        _mint(account, amount);
        // First stake: vote for yourself, so voting power works without a second step
        if (delegates(account) == address(0)) _delegate(account, account);

        emit Staked(account, amount);
    }

    function withdraw(address account, uint256 amount) public nonReentrant updateReward(account) {
        _authorize(account);
        if (amount == 0) revert ZeroAmount();

        _burn(account, amount);
        prm.safeTransfer(account, amount);

        emit Withdrawn(account, amount);
    }

    function getReward(address account) public nonReentrant updateReward(account) {
        _authorize(account);
        uint256 reward = rewards[account];
        if (reward > 0) {
            rewards[account] = 0;
            prm.safeTransfer(account, reward);
            emit RewardPaid(account, reward);
        }
    }

    // Unstake everything and collect the reward
    function exit(address account) external {
        withdraw(account, balanceOf(account));
        getReward(account);
    }

    // The account itself, or a transaction that the account started. The
    // second case covers wallets that forward transactions through a helper
    // contract. A stranger can never pass, and what this protects can only ever
    // move the account's own PRM back to the account.
    function _authorize(address account) internal view {
        if (msg.sender != account && tx.origin != account) revert NotAuthorized();
    }

    // ---------------------------------------------------------------------
    // Owner: fund and tune rewards
    // ---------------------------------------------------------------------

    // Pulls `reward` PRM from the owner (who must have approved it) and
    // streams it over the rewards duration. Adding to a running period spreads
    // what is left plus the new amount over a fresh period.
    function notifyRewardAmount(uint256 reward) external onlyOwner updateReward(address(0)) {
        prm.safeTransferFrom(msg.sender, address(this), reward);

        if (block.timestamp >= periodFinish) {
            rewardRate = reward / rewardsDuration;
        } else {
            uint256 leftover = (periodFinish - block.timestamp) * rewardRate;
            rewardRate = (reward + leftover) / rewardsDuration;
        }
        if (rewardRate == 0) revert RewardTooSmall();

        lastUpdateTime = block.timestamp;
        periodFinish = block.timestamp + rewardsDuration;
        emit RewardAdded(reward, rewardRate, periodFinish);
    }

    function setRewardsDuration(uint256 newDuration) external onlyOwner {
        if (block.timestamp < periodFinish) revert PeriodNotFinished();
        if (newDuration < 1 days) revert DurationTooShort();
        rewardsDuration = newDuration;
        emit RewardsDurationUpdated(newDuration);
    }

    // ---------------------------------------------------------------------
    // sPRM: non-transferable voting receipt, timestamp clock
    // ---------------------------------------------------------------------

    function _update(address from, address to, uint256 value) internal override(ERC20, ERC20Votes) {
        // Only minting (stake) and burning (withdraw) move sPRM
        if (from != address(0) && to != address(0)) revert NonTransferable();
        super._update(from, to, value);
    }

    function clock() public view override returns (uint48) {
        return uint48(block.timestamp);
    }

    // solhint-disable-next-line func-name-mixedcase
    function CLOCK_MODE() public pure override returns (string memory) {
        return "mode=timestamp";
    }
}
