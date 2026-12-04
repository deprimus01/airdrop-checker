import { Coins } from "lucide-react";
import { PageHeader, RequireWallet, EmptyState } from "../components/ui";
import StakePanel from "../components/StakePanel";
import StakePoolCard from "../components/StakePoolCard";
import { useStaking } from "../hooks/useStaking";
import { stakingEnabled } from "../utils/staking";

function StakeLive({ wallet }) {
  const staking = useStaking(wallet.account);
  return (
    <div className="grid-main">
      <div className="stack">
        <RequireWallet wallet={wallet} what="stake PRM and earn rewards">
          <StakePanel account={wallet.account} staking={staking} />
        </RequireWallet>
      </div>
      <StakePoolCard staking={staking} />
    </div>
  );
}

export default function StakePage({ wallet }) {
  return (
    <>
      <PageHeader
        title="Stake"
        subtitle="Stake PRM to earn rewards and get voting power"
      />
      {stakingEnabled ? (
        <StakeLive wallet={wallet} />
      ) : (
        <EmptyState
          icon={Coins}
          title="Staking opens soon"
          text="Stake PRM to earn rewards and get voting power. The reward pool is planned at 50,000 PRM, streamed over 90 days. No lock: unstake any time."
        />
      )}
    </>
  );
}
