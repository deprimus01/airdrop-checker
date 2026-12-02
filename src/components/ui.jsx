import { useState, useEffect } from "react";
import { AlertTriangle, Wallet, Network, ExternalLink, CheckCircle2 } from "lucide-react";
import { subscribe } from "../utils/toast";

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
// A calm note for something that failed to load, with an optional retry button
export function ErrorNote({ children, onRetry }) {
  return (
    <div className="error-note" role="alert">
      <span>{children}</span>
      {onRetry && (
        <button className="btn secondary sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

// Short message at the bottom of the screen, fed by utils/toast.js
export function ToastHost() {
  const [item, setItem] = useState(null);
  const [leaving, setLeaving] = useState(false);
  useEffect(
    () =>
      subscribe((next) => {
        setLeaving(false);
        setItem(next);
      }),
    [],
  );
  useEffect(() => {
    if (!item) return;
    const fade = setTimeout(() => setLeaving(true), 3400);
    const gone = setTimeout(() => setItem(null), 3640);
    return () => {
      clearTimeout(fade);
      clearTimeout(gone);
    };
  }, [item]);
  if (!item) return null;
  const Icon = item.kind === "ok" ? CheckCircle2 : AlertTriangle;
  return (
    <div className="toast-stage">
      <div className={`toast ${item.kind}${leaving ? " out" : ""}`} role="status">
        <span className="toast-coin">
          <Icon size={14} strokeWidth={3} />
        </span>
        <span className="toast-text">{item.message}</span>
      </div>
    </div>
  );
}

// "preview" is shown under the connect banner so the page is not empty.
export function RequireWallet({ wallet, what, preview = null, children }) {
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
      <>
        <div className="banner" role="status">
          <Wallet size={18} />
          <span>Connect a wallet to {what}.</span>
          <button className="btn sm" onClick={wallet.connect}>
            Connect wallet
          </button>
        </div>
        {preview}
      </>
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
