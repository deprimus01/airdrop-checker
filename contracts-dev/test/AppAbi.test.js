// Proves that what the app uses (src/utils/stakingAbi.js and stakingMath.js)
// matches the real PrimusStaking contract.

const path = require("path");
const { pathToFileURL } = require("url");
const { expect } = require("chai");
const { ethers, network } = require("hardhat");

const E = (n) => ethers.parseUnits(String(n), 18);
const DAY = 24 * 60 * 60;
const load = (file) => import(pathToFileURL(path.join(__dirname, "..", "..", "src", "utils", file)).href);

describe("app ABI and maths against PrimusStaking", () => {
  let abi, math, owner, alice, mallory, prm, staking, address;

  beforeEach(async () => {
    abi = await load("stakingAbi.js");
    math = await load("stakingMath.js");
    [owner, alice, mallory] = await ethers.getSigners();

    const token = await (await ethers.getContractFactory("PrimusToken")).deploy(1_000_000);
    const real = await (await ethers.getContractFactory("PrimusStaking")).deploy(
      await token.getAddress(),
      owner.address,
    );
    address = await real.getAddress();
    await token.transfer(alice.address, E(10_000));

    // From here on, talk to the contracts only through the app's ABI
    prm = new ethers.Contract(await token.getAddress(), abi.ERC20_ABI, alice);
    staking = new ethers.Contract(address, abi.STAKING_ABI, alice);
  });

  it("every function the app calls exists with the same signature", async () => {
    await prm.approve(address, E(1000));
    expect(await prm.allowance(alice.address, address)).to.equal(E(1000));

    await staking.stake(alice.address, E(1000));
    expect(await prm.balanceOf(alice.address)).to.equal(E(9000));
    expect(await staking.totalSupply()).to.equal(E(1000));

    const [staked, pending, delegatee, votes] = await staking.position(alice.address);
    expect(staked).to.equal(E(1000));
    expect(pending).to.equal(0n);
    expect(delegatee).to.equal(alice.address);
    expect(votes).to.equal(E(1000));

    expect(await staking.rewardRate()).to.equal(0n);
    expect(await staking.periodFinish()).to.equal(0n);
    expect(await staking.rewardsDuration()).to.equal(BigInt(90 * DAY));

    await staking.withdraw(alice.address, E(400));
    await staking.getReward(alice.address);
    await staking.exit(alice.address);
    expect(await prm.balanceOf(alice.address)).to.equal(E(10_000));
  });

  it("the pending reward the app projects equals what the contract reports", async () => {
    await prm.approve(address, E(1000));
    await staking.stake(alice.address, E(1000));

    // Fund 50,000 PRM over 90 days, with a second staker so the share is not 100%
    const realOwner = new ethers.Contract(address, abi.STAKING_ABI, owner);
    const fundingToken = (await ethers.getContractAt("PrimusToken", await prm.getAddress())).connect(owner);
    await fundingToken.approve(address, E(50_000));
    const fullStaking = await ethers.getContractAt("PrimusStaking", address);
    await fullStaking.connect(owner).notifyRewardAmount(E(50_000));
    await fundingToken.transfer(mallory.address, E(3000));
    await fundingToken.connect(mallory).approve(address, E(3000));
    await staking.connect(mallory).stake(mallory.address, E(3000));
    expect(realOwner).to.not.equal(undefined);

    // What the page reads at one moment
    const block = await ethers.provider.getBlock("latest");
    const readAt = block.timestamp;
    const [staked, pending] = await staking.position(alice.address);
    const totalStaked = await staking.totalSupply();
    const rewardRate = await staking.rewardRate();
    const periodFinish = await staking.periodFinish();

    // Time passes with no transactions; then compare the projection with the chain
    await network.provider.send("evm_increaseTime", [10 * DAY]);
    await network.provider.send("evm_mine");
    const later = (await ethers.provider.getBlock("latest")).timestamp;

    const projected = math.projectPending({ pending, staked, totalStaked, rewardRate, periodFinish, readAt, now: later });
    const [, actual] = await staking.position(alice.address);
    const diff = projected > actual ? projected - actual : actual - projected;
    expect(diff <= E(0.001), `projected ${projected} vs actual ${actual}`).to.equal(true);

    const perDay = math.rewardsPerDay(rewardRate);
    expect(perDay >= E(555) && perDay <= E(556), `rewards per day ${perDay}`).to.equal(true);
    const apr = math.estimateApr({ rewardRate, totalStaked, periodFinish, now: later });
    expect(apr > 1000, `apr ${apr}`).to.equal(true); // tiny test pool, so a huge percentage
  });

  it("the app can read the contract's errors from its ABI", async () => {
    // In a browser ethers fills in err.revert from the ABI. Here the error arrives
    // as raw data, so decode it with the same ABI: that proves the error list is right.
    const nameOf = (err) => err.revert?.name ?? staking.interface.parseError(err.data)?.name;

    // No approval yet
    try {
      await staking.stake.staticCall(alice.address, E(10));
      throw new Error("expected a revert");
    } catch (err) {
      expect(nameOf(err)).to.equal("ERC20InsufficientAllowance");
    }

    // A stranger acting for someone else
    try {
      await staking.connect(mallory).withdraw.staticCall(alice.address, E(1));
      throw new Error("expected a revert");
    } catch (err) {
      expect(nameOf(err)).to.equal("NotAuthorized");
    }

    try {
      await staking.stake.staticCall(alice.address, 0);
      throw new Error("expected a revert");
    } catch (err) {
      expect(nameOf(err)).to.equal("ZeroAmount");
    }
  });
});
