import { PageHeader, RequireWallet } from "../components/ui";
import LaunchClaimCard from "../components/LaunchClaimCard";
import RoundClaimCard from "../components/RoundClaimCard";
import RegistrationCard from "../components/RegistrationCard";

export default function ClaimPage({ wallet, claim }) {
  return (
    <>
      <PageHeader
        title="Claim"
        subtitle="Claim your airdrops and register for the next round"
      />
      <div className="grid-2">
        <div className="stack">
          <RequireWallet wallet={wallet} what="check and claim your airdrops">
            <LaunchClaimCard {...claim} />
            <RoundClaimCard account={wallet.account} />
          </RequireWallet>
        </div>
        <div className="stack">
          <RegistrationCard account={wallet.account} />
        </div>
      </div>
    </>
  );
}
