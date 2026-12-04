import { PageHeader, RequireWallet } from "../components/ui";
import LaunchClaimCard from "../components/LaunchClaimCard";
import RoundClaimCard from "../components/RoundClaimCard";
import RegistrationCard from "../components/RegistrationCard";

function subtitleFor(wallet, claim) {
  const ready =
    wallet.account &&
    wallet.onSepolia &&
    claim.status === "done" &&
    claim.result;
  if (ready && claim.result.eligible) {
    return claim.claimed
      ? "Launch airdrop claimed"
      : `${Number(claim.result.amount).toLocaleString()} PRM ready from the launch airdrop`;
  }
  return "Claim your airdrops and register for the next round";
}

export default function ClaimPage({ wallet, claim }) {
  const connected = Boolean(wallet.account);
  // Whatever is still unclaimed goes first
  const launch = <LaunchClaimCard key="launch" {...claim} />;
  const round = <RoundClaimCard key="round" account={wallet.account} />;

  return (
    <>
      <PageHeader title="Claim" subtitle={subtitleFor(wallet, claim)} />
      {!connected && (
        <RequireWallet wallet={wallet} what="check and claim your airdrops" />
      )}
      <div className="grid-2">
        <div className="stack">
          {connected && (
            <RequireWallet wallet={wallet} what="check and claim your airdrops">
              {claim.claimed ? [round, launch] : [launch, round]}
            </RequireWallet>
          )}
        </div>
        <div className="stack">
          <RegistrationCard account={wallet.account} />
        </div>
      </div>
    </>
  );
}
