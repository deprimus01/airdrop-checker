import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  Fuel,
  LayoutDashboard,
  Gift,
  Sparkles,
  TrendingUp,
  Coins,
  History,
  Wallet,
  ChevronDown,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  LogOut,
  AlertTriangle,
  Sun,
  Moon,
} from "lucide-react";
import { SEPOLIA, FAUCET_URL } from "../constants";
import { toast } from "../utils/toast";
import { getTheme, setTheme } from "../utils/theme";
import { ToastHost } from "./ui";
import ClaimCelebration from "./ClaimCelebration";
import ShareSheetHost from "./ShareSheet";
import { routeHref } from "../hooks/useRoute";

const NAV = [
  { id: "home", label: "Home", icon: LayoutDashboard },
  { id: "claim", label: "Claim", icon: Gift },
  { id: "collect", label: "Collect", icon: Sparkles },
  { id: "trade", label: "Trade", icon: TrendingUp },
  { id: "stake", label: "Stake", icon: Coins },
  { id: "activity", label: "Activity", icon: History },
];

const short = (address) => `${address.slice(0, 6)}…${address.slice(-4)}`;

// The connected wallet as a chip. The menu grows out of the chip and its
// items fade in one by one.
function WalletMenu({ wallet }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [theme, setThemeState] = useState(getTheme);
  const ref = useRef(null);

  const closeMenu = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
    }, 180);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onDown(event) {
      if (ref.current && !ref.current.contains(event.target)) closeMenu();
    }
    function onKey(event) {
      if (event.key === "Escape") closeMenu();
    }
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, closeMenu]);

  // While the menu is open, lift the top bar above a dimmed, blurred page
  useEffect(() => {
    document.body.classList.toggle("menu-open", open);
    return () => document.body.classList.remove("menu-open");
  }, [open]);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    setThemeState(next);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(wallet.account);
      setCopied(true);
      toast.ok("Address copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked in some browsers, so fail quietly
    }
  }

  function toggle() {
    if (closing) return;
    if (open) closeMenu();
    else setOpen(true);
  }

  return (
    <div className="menu-wrap" ref={ref}>
      <button
        className="wallet-chip"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="dot" />
        <span className="mono">{short(wallet.account)}</span>
        <ChevronDown size={14} />
      </button>

      {open &&
        createPortal(<div className={`menu-scrim${closing ? " out" : ""}`} aria-hidden="true" />, document.body)}

      {open && (
        <div className={`menu${closing ? " out" : ""}`} role="menu">
          <div className="menu-card">
            <div className="menu-av">
              <img src="/prm-logo.png" alt="" width="44" height="44" />
            </div>
            <div>
              <div className="menu-addr">{short(wallet.account)}</div>
              <div className={`menu-net${wallet.onSepolia ? "" : " bad"}`}>
                ● {wallet.onSepolia ? "Sepolia" : "Wrong network"}
              </div>
            </div>
          </div>
          <a
            className="menu-item"
            style={{ "--i": 1 }}
            role="menuitem"
            href={routeHref("activity")}
            onClick={closeMenu}
          >
            <History size={16} />
            Activity
          </a>
          <div className="menu-sep" />
          <button className="menu-item" style={{ "--i": 2 }} role="menuitem" onClick={copy}>
            {copied ? <Check size={16} className="icon-ok" /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy address"}
          </button>
          <a
            className="menu-item"
            style={{ "--i": 3 }}
            role="menuitem"
            href={`${SEPOLIA.blockExplorerUrls[0]}/address/${wallet.account}`}
            target="_blank"
            rel="noreferrer"
            onClick={closeMenu}
          >
            <ExternalLink size={16} />
            View on Etherscan
          </a>
          <div className="menu-sep" />
          <button
            className="menu-item"
            style={{ "--i": 4 }}
            role="menuitemcheckbox"
            aria-checked={theme === "light"}
            onClick={toggleTheme}
          >
            {theme === "light" ? <Sun size={16} /> : <Moon size={16} />}
            Light mode
            <span className={`switch${theme === "light" ? " on" : ""}`} aria-hidden="true" />
          </button>
          <div className="menu-sep" />
          <button
            className="menu-item"
            style={{ "--i": 5 }}
            role="menuitem"
            onClick={() => {
              closeMenu();
              wallet.switchWallet();
            }}
          >
            <RefreshCw size={16} />
            Switch wallet
          </button>
          <button
            className="menu-item danger"
            style={{ "--i": 6 }}
            role="menuitem"
            onClick={() => {
              closeMenu();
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

export default function Layout({
  route,
  wallet,
  error,
  onDismissError,
  onShowIntro,
  lowGas,
  children,
}) {
  useEffect(() => {
    const item = NAV.find((n) => n.id === route);
    document.title = `${item ? item.label : "Home"} · Primus-dApp`;
  }, [route]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href={routeHref("home")}>
            <span className="coin coin-sm">
              <img src="/prm-logo.png" alt="" width="34" height="34" />
            </span>
            Primus-dApp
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
              <span className="pill warn pill-sepolia">
                <AlertTriangle size={13} />
                Wrong network
              </span>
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
      {wallet.account && !wallet.onSepolia && (
        <div className="netbar" role="alert">
          <AlertTriangle size={16} />
          <span>Your wallet is on the wrong network. Switch to Sepolia to claim, register or mint.</span>
          <button className="btn sm" onClick={wallet.switchToSepolia}>
            Switch to Sepolia
          </button>
        </div>
      )}
      {lowGas && (
        <div className="netbar" role="status">
          <Fuel size={16} />
          <span>You are low on Sepolia ETH. You need a little to pay for gas on every transaction.</span>
          <a className="btn sm" href={FAUCET_URL} target="_blank" rel="noreferrer">
            Get free Sepolia ETH
          </a>
        </div>
      )}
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
        <div className="page" key={route}>
          {children}
        </div>
      </main>

      <footer className="foot">
        Primus dApp · Sepolia test network only · tokens have no real value ·{" "}
        <button className="foot-link" onClick={onShowIntro}>
          How it works
        </button>
      </footer>

      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => n.id !== "activity").map(({ id, label, icon: Icon }) => (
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
      <ToastHost />
      <ClaimCelebration />
      <ShareSheetHost />
    </>
  );
}
