import { PageHeader, RequireWallet } from "../components/ui";
import NftSection from "../components/NftSection";
import BadgeSection from "../components/BadgeSection";

export default function CollectPage({ wallet, claim }) {
  return (
    <>
      <PageHeader
        title="Collect"
        subtitle="Mint your Genesis NFT and the claimer badge"
      />
      <RequireWallet wallet={wallet} what="see and mint your collectibles">
        <div className="grid-2">
          <NftSection account={wallet.account} />
          <BadgeSection account={wallet.account} claimed={claim.claimed} />
        </div>
      </RequireWallet>
    </>
  );
}
