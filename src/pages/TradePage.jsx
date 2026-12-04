import { Coins } from "lucide-react";
import { PageHeader, Card } from "../components/ui";
import { usePoolPrice } from "../hooks/usePoolPrice";
import { usePoolStats } from "../hooks/usePoolStats";
import PriceHero from "../components/PriceHero";
import PoolStats from "../components/PoolStats";
import RecentSwaps from "../components/RecentSwaps";
import AddTokenButton from "../components/AddTokenButton";

// Public page: the market needs no wallet
export default function TradePage({ wallet }) {
  const priceState = usePoolPrice();
  const stats = usePoolStats();
  const canAdd = Boolean(
    wallet.hasWallet && wallet.account && wallet.onSepolia,
  );

  return (
    <>
      <PageHeader
        title="Trade"
        subtitle="PRM / ETH on Uniswap v4, Sepolia test network"
      />
      <div className="grid-main">
        <div className="stack">
          <PriceHero priceState={priceState} stats={stats} />
          <RecentSwaps stats={stats} />
        </div>
        <div className="stack">
          <PoolStats stats={stats} />
          <Card title="Add PRM to your wallet" icon={Coins}>
            <AddTokenButton key={String(canAdd)} canAdd={canAdd} />
          </Card>
        </div>
      </div>
    </>
  );
}
