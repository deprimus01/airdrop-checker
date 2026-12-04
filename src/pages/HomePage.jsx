import {
  Wallet,
  Gift,
  Sparkles,
  TrendingUp,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { routeHref } from "../hooks/useRoute";
import { Card, RequireWallet } from "../components/ui";
import HomeOverview from "../components/HomeOverview";
import PriceTeaser from "../components/PriceTeaser";

const STEPS = [
  {
    to: "claim",
    icon: Gift,
    tone: "brand",
    title: "Claim your airdrop",
    sub: "Check eligibility and claim PRM",
  },
  {
    to: "collect",
    icon: Sparkles,
    tone: "accent",
    title: "Collect",
    sub: "Mint the Genesis NFT and claimer badge",
  },
  {
    to: "trade",
    icon: TrendingUp,
    tone: "brand",
    title: "Trade PRM",
    sub: "Live price and swaps on Uniswap v4",
  },
];

// What a visitor sees before connecting a wallet
function Landing({ wallet }) {
  return (
    <div className="stack" style={{ gap: 16 }}>
      {wallet.account && !wallet.onSepolia && (
        <RequireWallet wallet={wallet} what="continue" />
      )}

      <section className="hero">
        <div className="hero-top">
          <div>
            <h1>Claim PRM, collect Genesis NFTs and trade on Uniswap.</h1>
            <p className="lead">
              Primus is a practice dApp on the Sepolia test network. Connect a
              wallet to check your airdrop, register for the next round and mint
              your collectibles. Test tokens have no real value.
            </p>
          </div>
          <div className="coin" style={{ alignSelf: "flex-start" }}>
            <img src="/prm-logo.png" alt="PRM" width="64" height="64" />
          </div>
        </div>

        <div className="hero-actions" style={{ marginTop: 0 }}>
          {wallet.hasWallet ? (
            !wallet.account && (
              <button
                className="btn"
                onClick={wallet.connect}
                style={{ maxWidth: 240 }}
              >
                <Wallet size={16} />
                Connect wallet
              </button>
            )
          ) : (
            <a
              className="btn link-btn"
              href="https://metamask.io/download/"
              target="_blank"
              rel="noreferrer"
              style={{ maxWidth: 240 }}
            >
              <ExternalLink size={16} />
              Install MetaMask
            </a>
          )}
          <a
            className="btn secondary"
            href={routeHref("trade")}
            style={{ maxWidth: 200 }}
          >
            View the market
          </a>
        </div>
      </section>

      <div className="grid-2">
        <PriceTeaser />
        <Card title="What you can do" icon={Gift}>
          <div className="list">
            {STEPS.map(({ to, icon: Icon, tone, title, sub }) => (
              <a className="list-item" href={routeHref(to)} key={to}>
                <span className={`ico ${tone}`}>
                  <Icon size={18} />
                </span>
                <span className="list-main">
                  <div className="list-title">{title}</div>
                  <div className="list-sub">{sub}</div>
                </span>
                <ArrowRight size={16} color="var(--text-3)" />
              </a>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function HomePage({ wallet }) {
  if (wallet.account && wallet.onSepolia) {
    return <HomeOverview account={wallet.account} />;
  }
  return <Landing wallet={wallet} />;
}
