import { useState } from "react";
import { Sparkles, BadgeCheck } from "lucide-react";
import { PageHeader, RequireWallet, Card } from "../components/ui";
import NftSection from "../components/NftSection";
import BadgeSection from "../components/BadgeSection";

// Shown under the connect banner so the page is not empty
const PREVIEW = (
  <div className="grid-2">
    <Card title="Primus Genesis NFT" icon={Sparkles}>
      <p className="nft-note">Free mint for allowlisted wallets.</p>
    </Card>
    <Card title="Airdrop Claimer Badge" icon={BadgeCheck}>
      <p className="nft-note">
        A soulbound badge for wallets that claimed PRM.
      </p>
    </Card>
  </div>
);

export default function CollectPage({ wallet, claim }) {
  const [nftMinted, setNftMinted] = useState(null);
  const [badgeOwned, setBadgeOwned] = useState(null);
  const known = nftMinted !== null && badgeOwned !== null;
  const collected = (nftMinted ? 1 : 0) + (badgeOwned ? 1 : 0);

  return (
    <>
      <PageHeader
        title="Collect"
        subtitle={
          wallet.account && known
            ? `${collected} of 2 collected`
            : "Mint your Genesis NFT and the claimer badge"
        }
      />
      <RequireWallet
        wallet={wallet}
        what="mint your collectibles"
        preview={PREVIEW}
      >
        <div className="grid-2">
          <NftSection account={wallet.account} onState={setNftMinted} />
          <BadgeSection
            account={wallet.account}
            claimed={claim.claimed}
            onState={setBadgeOwned}
          />
        </div>
      </RequireWallet>
    </>
  );
}
