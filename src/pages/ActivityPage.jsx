import { History } from "lucide-react";
import { PageHeader, RequireWallet, EmptyState } from "../components/ui";
import HistoryCard from "../components/HistoryCard";
import { historyEnabled } from "../utils/chainHistory";

export default function ActivityPage({ wallet }) {
  return (
    <>
      <PageHeader title="Activity" subtitle="Your recent PRM, NFT and badge activity" />
      <RequireWallet wallet={wallet} what="see your activity">
        {historyEnabled ? (
          <HistoryCard account={wallet.account} limit={40} />
        ) : (
          <EmptyState
            icon={History}
            tone="muted"
            title="Activity is not set up"
            text="This deployment has no history service configured."
          />
        )}
      </RequireWallet>
    </>
  );
}
