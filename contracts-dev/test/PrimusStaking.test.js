const { expect } = require("chai");
const { ethers, network } = require("hardhat");

const E = (n) => ethers.parseUnits(String(n), 18);
const DAY = 24 * 60 * 60;

async function increase(seconds) {
  await network.provider.send("evm_increaseTime", [seconds]);
  await network.provider.send("evm_mine");
}

async function now() {
  return (await ethers.provider.getBlock("latest")).timestamp;
}

// Passes when the call reverts with the named custom error. Errors that bubble
// up through another contract arrive as raw data, so the selector is checked too.
async function reverts(promise, name, iface) {
  try {
    await promise;
  } catch (err) {
    const message = String(err.message || err);
    const selector = iface ? iface.getError(name).selector : null;
    expect(
      message.includes(name) || (selector && message.includes(selector)),
      `expected ${name}, got: ${message.slice(0, 200)}`,
    ).to.equal(true);
    return;
  }
  throw new Error(`expected a revert with ${name}, but the call succeeded`);
}

// a and b within `tolerance` of each other
function near(a, b, tolerance) {
  const diff = a > b ? a - b : b - a;
  expect(diff <= tolerance, `${a} and ${b} differ by more than ${tolerance}`).to.equal(true);
}

describe("PrimusStaking", () => {
  let owner, alice, bob, mallory;
  let prm, staking, stakingAddress;

  beforeEach(async () => {
    [owner, alice, bob, mallory] = await ethers.getSigners();

    prm = await (await ethers.getContractFactory("PrimusToken")).deploy(1_000_000);
    staking = await (await ethers.getContractFactory("PrimusStaking")).deploy(
      await prm.getAddress(),
      owner.address,
    );
    stakingAddress = await staking.getAddress();

    for (const user of [alice, bob]) {
      await prm.transfer(user.address, E(10_000));
      await prm.connect(user).approve(stakingAddress, ethers.MaxUint256);
    }
  });

  async function fund(amount) {
    await prm.approve(stakingAddress, amount);
    await staking.notifyRewardAmount(amount);
  }

  describe("staking", () => {
    it("mints sPRM 1:1, pulls the PRM and votes for the staker", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));

      expect(await staking.balanceOf(alice.address)).to.equal(E(1000));
      expect(await prm.balanceOf(stakingAddress)).to.equal(E(1000));
      expect(await prm.balanceOf(alice.address)).to.equal(E(9000));
      expect(await staking.delegates(alice.address)).to.equal(alice.address);
      expect(await staking.getVotes(alice.address)).to.equal(E(1000));

      const [staked, pending, delegatee, votes] = await staking.position(alice.address);
      expect(staked).to.equal(E(1000));
      expect(pending).to.equal(0n);
      expect(delegatee).to.equal(alice.address);
      expect(votes).to.equal(E(1000));
    });

    it("rejects zero amounts and stakes without approval", async () => {
      await reverts(staking.connect(alice).stake(alice.address, 0), "ZeroAmount");
      await reverts(staking.connect(alice).withdraw(alice.address, 0), "ZeroAmount");

      await prm.transfer(mallory.address, E(10));
      await reverts(
        staking.connect(mallory).stake(mallory.address, E(10)),
        "ERC20InsufficientAllowance",
      );
    });

    it("withdraw burns sPRM, returns PRM and removes the votes", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await staking.connect(alice).withdraw(alice.address, E(400));

      expect(await staking.balanceOf(alice.address)).to.equal(E(600));
      expect(await prm.balanceOf(alice.address)).to.equal(E(9400));
      expect(await staking.getVotes(alice.address)).to.equal(E(600));

      await reverts(
        staking.connect(alice).withdraw(alice.address, E(601)),
        "ERC20InsufficientBalance",
      );
    });
  });

  describe("who may act for an account", () => {
    it("strangers cannot stake, withdraw or claim for someone else", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));

      await reverts(staking.connect(mallory).stake(alice.address, E(1)), "NotAuthorized");
      await reverts(staking.connect(mallory).withdraw(alice.address, E(1)), "NotAuthorized");
      await reverts(staking.connect(mallory).getReward(alice.address), "NotAuthorized");
      await reverts(staking.connect(mallory).exit(alice.address), "NotAuthorized");
    });

    it("works through a forwarding contract when the account started the transaction", async () => {
      const forwarder = await (await ethers.getContractFactory("TxOriginForwarder")).deploy();
      const target = stakingAddress;

      // alice sends the transaction; the staking contract sees the forwarder as msg.sender
      const stakeData = staking.interface.encodeFunctionData("stake", [alice.address, E(500)]);
      await forwarder.connect(alice).forward(target, stakeData);
      expect(await staking.balanceOf(alice.address)).to.equal(E(500));

      const exitData = staking.interface.encodeFunctionData("exit", [alice.address]);
      await forwarder.connect(alice).forward(target, exitData);
      expect(await staking.balanceOf(alice.address)).to.equal(0n);
      expect(await prm.balanceOf(alice.address)).to.equal(E(10_000));

      // but a stranger sending through the forwarder is still refused
      const hostile = staking.interface.encodeFunctionData("withdraw", [alice.address, E(1)]);
      await reverts(
        forwarder.connect(mallory).forward(target, hostile),
        "NotAuthorized",
        staking.interface,
      );
    });
  });

  describe("sPRM", () => {
    it("cannot be transferred", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));

      await reverts(staking.connect(alice).transfer(bob.address, E(1)), "NonTransferable");

      await staking.connect(alice).approve(bob.address, E(1));
      await reverts(
        staking.connect(bob).transferFrom(alice.address, bob.address, E(1)),
        "NonTransferable",
      );
    });

    it("uses the timestamp clock and keeps a voting history", async () => {
      expect(await staking.CLOCK_MODE()).to.equal("mode=timestamp");

      await staking.connect(alice).stake(alice.address, E(1000));
      const stakedAt = await now();
      await increase(100);
      await staking.connect(alice).withdraw(alice.address, E(1000));
      await increase(100);

      expect(await staking.getPastVotes(alice.address, stakedAt)).to.equal(E(1000));
      expect(await staking.getVotes(alice.address)).to.equal(0n);
    });

    it("can be delegated to someone else, and a later stake keeps that choice", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await staking.connect(alice).delegate(bob.address);

      expect(await staking.getVotes(alice.address)).to.equal(0n);
      expect(await staking.getVotes(bob.address)).to.equal(E(1000));

      await staking.connect(alice).stake(alice.address, E(500));
      expect(await staking.delegates(alice.address)).to.equal(bob.address);
      expect(await staking.getVotes(bob.address)).to.equal(E(1500));
    });
  });

  describe("rewards", () => {
    it("a single staker earns the whole stream", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await fund(E(90_000)); // 1,000 PRM per day for 90 days

      await increase(DAY);
      near(await staking.earned(alice.address), E(1000), E(1));

      await increase(9 * DAY);
      near(await staking.earned(alice.address), E(10_000), E(2));
    });

    it("splits the stream in proportion to the stake", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await staking.connect(bob).stake(bob.address, E(3000));
      await fund(E(90_000));

      await increase(10 * DAY);
      near(await staking.earned(alice.address), E(2500), E(3));
      near(await staking.earned(bob.address), E(7500), E(3));
    });

    it("only earns from when a stake is made", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await fund(E(90_000));
      await increase(5 * DAY);

      // bob joins with three times the stake after day 5
      await staking.connect(bob).stake(bob.address, E(3000));
      await increase(5 * DAY);

      // alice: 5 days alone (5,000) + 5 days at one quarter (1,250)
      near(await staking.earned(alice.address), E(6250), E(4));
      near(await staking.earned(bob.address), E(3750), E(4));
    });

    it("getReward pays out and resets, and exit returns the stake too", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await fund(E(90_000));
      await increase(DAY);

      const before = await prm.balanceOf(alice.address);
      await staking.connect(alice).getReward(alice.address);
      const paid = (await prm.balanceOf(alice.address)) - before;
      near(paid, E(1000), E(1));
      expect(await staking.rewards(alice.address)).to.equal(0n);
      near(await staking.earned(alice.address), 0n, E(0.1));

      await increase(DAY);
      await staking.connect(alice).exit(alice.address);
      expect(await staking.balanceOf(alice.address)).to.equal(0n);
      expect((await prm.balanceOf(alice.address)) > E(10_000)).to.equal(true);
    });

    it("never promises more than the contract holds", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await staking.connect(bob).stake(bob.address, E(2000));
      await fund(E(90_000));

      for (const days of [1, 7, 30, 60]) {
        await increase(days * DAY);
        const owed = (await staking.earned(alice.address)) + (await staking.earned(bob.address));
        const spare = (await prm.balanceOf(stakingAddress)) - (await staking.totalSupply());
        expect(owed <= spare, `owed ${owed} exceeds spare ${spare} after ${days} days`).to.equal(true);
      }

      // Everyone leaves after the period: what is left is only rounding dust
      await increase(30 * DAY);
      await staking.connect(alice).exit(alice.address);
      await staking.connect(bob).exit(bob.address);
      expect((await prm.balanceOf(stakingAddress)) < E(0.001)).to.equal(true);
      expect(await staking.totalSupply()).to.equal(0n);
    });

    it("stops paying when the period ends", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await fund(E(9_000)); // 100 per day for 90 days
      await increase(120 * DAY);

      near(await staking.earned(alice.address), E(9_000), E(1));
    });

    it("rewards for time when nobody is staked are not paid out", async () => {
      await fund(E(90_000)); // starts with an empty pool
      await increase(10 * DAY);
      await staking.connect(alice).stake(alice.address, E(1000));
      await increase(DAY);

      // only the day after the stake counts
      near(await staking.earned(alice.address), E(1000), E(2));
    });
  });

  describe("owner controls", () => {
    it("only the owner can fund rewards or change the duration", async () => {
      await prm.connect(alice).approve(stakingAddress, E(100));
      await reverts(
        staking.connect(alice).notifyRewardAmount(E(100)),
        "OwnableUnauthorizedAccount",
      );
      await reverts(
        staking.connect(alice).setRewardsDuration(30 * DAY),
        "OwnableUnauthorizedAccount",
      );
    });

    it("funding pulls the PRM from the owner and sets the stream", async () => {
      const ownerBefore = await prm.balanceOf(owner.address);
      await fund(E(90_000));

      expect(ownerBefore - (await prm.balanceOf(owner.address))).to.equal(E(90_000));
      expect(await prm.balanceOf(stakingAddress)).to.equal(E(90_000));
      expect(await staking.rewardRate()).to.equal(E(90_000) / BigInt(90 * DAY));
      near(BigInt(await staking.periodFinish()), BigInt(await now()) + BigInt(90 * DAY), 5n);
    });

    it("funding fails without approval", async () => {
      await reverts(staking.notifyRewardAmount(E(100)), "ERC20InsufficientAllowance");
    });

    it("adding to a running period spreads what is left plus the new amount", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await fund(E(90_000));
      await increase(45 * DAY); // 45,000 PRM left to stream
      await fund(E(45_000)); // 90,000 over a fresh 90 days = 1,000 per day

      // A few seconds of the old stream have passed, so allow 0.001% either way
      near(await staking.rewardRate(), E(1000) / BigInt(DAY), E(1000) / BigInt(DAY) / 100_000n);

      await increase(DAY);
      // 45 days at 1,000 per day, then one more day at the new rate
      near(await staking.earned(alice.address), E(46_000), E(5));
    });

    it("rejects a reward too small to stream", async () => {
      await prm.approve(stakingAddress, 1n);
      await reverts(staking.notifyRewardAmount(1n), "RewardTooSmall");
    });

    it("the duration can change only between periods, and not below a day", async () => {
      await staking.connect(alice).stake(alice.address, E(1000));
      await fund(E(90_000));
      await reverts(staking.setRewardsDuration(30 * DAY), "PeriodNotFinished");

      await increase(91 * DAY);
      await reverts(staking.setRewardsDuration(DAY - 1), "DurationTooShort");
      await staking.setRewardsDuration(30 * DAY);
      expect(await staking.rewardsDuration()).to.equal(BigInt(30 * DAY));
    });

    it("ownership can move, for example to a governor", async () => {
      await staking.transferOwnership(bob.address);
      expect(await staking.owner()).to.equal(bob.address);

      await prm.transfer(bob.address, E(100));
      await prm.connect(bob).approve(stakingAddress, E(100));
      await staking.connect(bob).notifyRewardAmount(E(100));
    });
  });
});
