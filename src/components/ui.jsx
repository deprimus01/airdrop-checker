import { AlertTriangle, Wallet, Network, ExternalLink } from "lucide-react";

// Small building blocks shared by every page, so spacing, type and tone stay
// consistent. Styles live in index.css.

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ title, icon: Icon, action, className = "", children }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          <h2 className="card-title">
            {Icon && <Icon size={18} />}
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

// tone: ok | info | warn | danger | muted
export function Pill({ tone = "muted", icon: Icon, children }) {
  return (
    <span className={`pill ${tone}`}>
      {Icon && <Icon size={13} />}
      {children}
    </span>
  );
}

export function Stat({ label, value, hint }) {
  return (
    <div className="stat">
      <div className="eyebrow">{label}</div>
      <div className="value">{value}</div>
      {hint && <div className="hint">{hint}</div>}
    </div>
  );
}

export function Skeleton({ width = "100%", height = 16 }) {
  return <span className="skeleton" style={{ width, height }} />;
}

export function EmptyState({ icon: Icon, tone = "brand", title, text, action }) {
  return (
    <div className="card empty">
      {Icon && (
        <div className={`ico ${tone}`}>
          <Icon size={24} />
        </div>
      )}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

// Shows its children only when a wallet is connected on Sepolia. Otherwise it
// shows the one step the visitor needs next.
export function RequireWallet({ wallet, what, children }) {
  if (!wallet.hasWallet) {
    return (
      <EmptyState
        icon={AlertTriangle}
        tone="warn"
        title="No wallet detected"
        text="You need a browser wallet to use this page. Install MetaMask and refresh."
        action={
          <a
            className="btn link-btn"
            href="https://metamask.io/download/"
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={16} />
            Install MetaMask
          </a>
        }
      />
    );
  }

  if (!wallet.account) {
    return (
      <EmptyState
        icon={Wallet}
        title="Connect your wallet"
        text={`Connect a wallet to ${what}.`}
        action={
          <button className="btn" onClick={wallet.connect}>
            <Wallet size={16} />
            Connect wallet
          </button>
        }
      />
    );
  }

  if (!wallet.onSepolia) {
    return (
      <EmptyState
        icon={Network}
        tone="warn"
        title="Wrong network"
        text="This app runs on the Sepolia test network. Switch to continue."
        action={
          <button className="btn" onClick={wallet.switchToSepolia}>
            <Network size={16} />
            Switch to Sepolia
          </button>
        }
      />
    );
  }

  return children;
}
