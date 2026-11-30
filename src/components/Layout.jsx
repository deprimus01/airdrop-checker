import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  Gift,
  Sparkles,
  TrendingUp,
  History,
  Wallet,
  ChevronDown,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  LogOut,
  AlertTriangle,
} from "lucide-react";
import { SEPOLIA } from "../constants";
import { routeHref } from "../hooks/useRoute";

const NAV = [
  { id: "home", label: "Home", icon: LayoutDashboard },
  { id: "claim", label: "Claim", icon: Gift },
  { id: "collect", label: "Collect", icon: Sparkles },
  { id: "trade", label: "Trade", icon: TrendingUp },
  { id: "activity", label: "Activity", icon: History },
];

const short = (address) => `${address.slice(0, 6)}…${address.slice(-4)}`;

// The connected wallet as a chip with a small menu
function WalletMenu({ wallet }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onDown(event) {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    }
    function onKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(wallet.account);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked in some browsers, so fail quietly
    }
  }

  return (
    <div className="menu-wrap" ref={ref}>
      <button
        className="wallet-chip"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="dot" />
        <span className="mono">{short(wallet.account)}</span>
        <ChevronDown size={14} />
      </button>

      {open && (
        <div className="menu" role="menu">
          <button className="menu-item" role="menuitem" onClick={copy}>
            {copied ? <Check size={16} className="icon-ok" /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy address"}
          </button>
          <a
            className="menu-item"
            role="menuitem"
            href={`${SEPOLIA.blockExplorerUrls[0]}/address/${wallet.account}`}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={16} />
            View on Etherscan
          </a>
          <div className="menu-sep" />
          <button
            className="menu-item"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              wallet.switchWallet();
            }}
          >
            <RefreshCw size={16} />
            Switch wallet
          </button>
          <button
            className="menu-item"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              wallet.disconnect();
            }}
          >
            <LogOut size={16} />
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}

// App shell: top bar with navigation on desktop, bottom tab bar on phones.
export default function Layout({ route, wallet, error, onDismissError, children }) {
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href={routeHref("home")}>
            <img src="/prm-logo.png" alt="" width="34" height="34" />
            Primus
          </a>

          <nav className="nav-desktop" aria-label="Main">
            {NAV.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                className={`nav-link${route === id ? " on" : ""}`}
                href={routeHref(id)}
                aria-current={route === id ? "page" : undefined}
              >
                <Icon size={16} />
                {label}
              </a>
            ))}
          </nav>

          <div className="topbar-right">
            {wallet.account && wallet.onSepolia && (
              <span className="pill ok pill-sepolia">Sepolia</span>
            )}
            {wallet.account && !wallet.onSepolia && (
              <button className="btn sm secondary" onClick={wallet.switchToSepolia}>
                <AlertTriangle size={14} />
                Wrong network
              </button>
            )}
            {wallet.account ? (
              <WalletMenu wallet={wallet} />
            ) : (
              wallet.hasWallet && (
                <button className="btn sm" onClick={wallet.connect}>
                  <Wallet size={14} />
                  Connect wallet
                </button>
              )
            )}
          </div>
        </div>
      </header>

      <main className="container">
        {error && (
          <div className="alert" role="alert">
            <AlertTriangle size={18} />
            <span className="grow">{error}</span>
            <button onClick={onDismissError} aria-label="Dismiss message">
              ×
            </button>
          </div>
        )}
        {children}
      </main>

      <footer className="foot">
        Primus dApp · Sepolia test network only · tokens have no real value
      </footer>

      <nav className="tabbar" aria-label="Main">
        {NAV.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            className={`tab${route === id ? " on" : ""}`}
            href={routeHref(id)}
            aria-current={route === id ? "page" : undefined}
          >
            <Icon size={22} />
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}
