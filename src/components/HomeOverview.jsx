import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Gift,
  ClipboardList,
  Sparkles,
  BadgeCheck,
  RefreshCw,
  ChevronRight,
  TrendingUp,
} from "lucide-react";
import { getDashboard } from "../utils/dashboard";
import { getNftProof } from "../utils/nft";
import Odometer from "./Odometer";
import ProgressRing from "./ProgressRing";
import { routeHref } from "../hooks/useRoute";
import { Card, Pill, Skeleton, PageHeader } from "./ui";
import PriceTeaser from "./PriceTeaser";

const fmt = (value, digits) =>
  Number(value).toLocaleString(undefined, { maximumFractionDigits: digits });

// One row of the status list: where it leads, what it is, and its state
function buildStatus(data) {
  const rows = [];

  const launch = data.launch;
  rows.push({
    key: "launch",
    to: "claim",
    icon: Gift,
    tone: "brand",
    title: "Launch airdrop",
    sub: launch?.eligible ? `${launch.amount.toLocaleString()} PRM allocation` : "Allowlist airdrop",
    pill: !launch
      ? { tone: "muted", text: "Unavailable" }
      : !launch.eligible
        ? { tone: "muted", text: "Not on the list" }
        : launch.claimed
          ? { tone: "ok", text: "Claimed" }
          : { tone: "warn", text: "Ready to claim" },
  });

  if (data.rounds !== null) {
    const ready = data.rounds.filter((r) => !r.claimed).length;
    rows.push({
      key: "rounds",
      to: "claim",
      icon: Gift,
      tone: "brand",
      title: "Round airdrops",
      sub: "Registration rounds",
      pill:
        data.rounds.length === 0
          ? { tone: "muted", text: "No live round" }
          : ready > 0
            ? { tone: "warn", text: `${ready} ready` }
            : { tone: "ok", text: "Claimed" },
    });
  }

  if (data.registration) {
    const { registered, phase, name } = data.registration;
    rows.push({
      key: "registration",
      to: "claim",
      icon: ClipboardList,
      tone: "accent",
      title: "Registration",
      sub: name,
      pill: registered
        ? { tone: "ok", text: "Registered" }
        : phase === "open"
          ? { tone: "info", text: "Open" }
          : phase === "upcoming"
            ? { tone: "muted", text: "Opens soon" }
            : phase === "full"
              ? { tone: "muted", text: "Full" }
              : { tone: "muted", text: "Closed" },
    });
  }

  rows.push({
    key: "nft",
    to: "collect",
    icon: Sparkles,
    tone: "accent",
    title: "Genesis NFT",
    sub: "Primus collection",
    pill: !data.nft
      ? { tone: "muted", text: "Unavailable" }
      : data.nft.minted
        ? { tone: "ok", text: data.nft.tokenId ? `Token #${data.nft.tokenId}` : "Minted" }
        : { tone: "muted", text: "Not minted" },
  });

  rows.push({
    key: "badge",
    to: "collect",
    icon: BadgeCheck,
    tone: "accent",
    title: "Claimer badge",
    sub: "Soulbound badge",
    pill: !data.badge
      ? { tone: "muted", text: "Unavailable" }
      : data.badge.owned
        ? { tone: "ok", text: "Minted" }
        : { tone: "muted", text: "Not minted" },
  });

  return rows;
}

// Everything this wallet can do, and whether it is done. Connecting counts as
// the first task. Tasks that do not apply to the wallet are left out.
function getTasks(data, account) {
  const tasks = [{ id: "connect", done: true }];
  if (data.launch?.eligible) tasks.push({ id: "claim", done: data.launch.claimed });
  (data.rounds || []).forEach((r, i) => tasks.push({ id: `round${i}`, done: r.claimed }));
  if (data.registration && (data.registration.registered || data.registration.phase === "open")) {
    tasks.push({ id: "register", done: data.registration.registered });
  }
  if (data.nft && (data.nft.minted || getNftProof(account))) {
    tasks.push({ id: "nft", done: data.nft.minted });
  }
  if (data.badge && (data.badge.owned || data.launch?.eligible)) {
    tasks.push({ id: "badge", done: data.badge.owned });
  }
  return tasks;
}

// The one button the hero leads with
function primaryAction(data) {
  const launchReady = data.launch?.eligible && !data.launch.claimed;
  const roundsReady = data.rounds ? data.rounds.some((r) => !r.claimed) : false;
  if (launchReady && !roundsReady) {
    return { to: "claim", icon: Gift, label: `Claim ${fmt(data.launch.amount, 0)} PRM` };
  }
  if (launchReady || roundsReady) {
    return { to: "claim", icon: Gift, label: "Claim your airdrops" };
  }
  if (data.nft && !data.nft.minted) {
    return { to: "collect", icon: Sparkles, label: "Mint your Genesis NFT" };
  }
  return { to: "trade", icon: TrendingUp, label: "Trade PRM" };
}

// Home page for a connected wallet: balance hero, status of everything, price
export default function HomeOverview({ account }) {
  const [data, setData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getDashboard(account).then((result) => {
      if (!cancelled) setData(result);
    });
    return () => {
      cancelled = true;
    };
  }, [account, refreshKey]);

  // Data from a previous wallet counts as not loaded yet
  const ready = data && data.account === account;

  function refresh() {
    setData(null);
    setRefreshKey((k) => k + 1);
  }

  const tasks = ready ? getTasks(data, account) : [];
  const done = tasks.filter((t) => t.done).length;
  const todo = tasks.length - done;
  const action = ready ? primaryAction(data) : { to: "claim", icon: Gift, label: "Claim" };
  const ActionIcon = action.icon;
  const subtitle = !ready
    ? "Your wallet at a glance"
    : todo > 0
      ? `${todo} ${todo === 1 ? "thing" : "things"} to do`
      : "All caught up";

  return (
    <>
    <PageHeader
      title="Overview"
      subtitle={subtitle}
      action={tasks.length > 1 ? <ProgressRing done={done} total={tasks.length} /> : null}
    />
    <div className="stack" style={{ gap: 16 }}>
      <section className="hero">
        <div className="hero-top">
          <div>
            <div className="eyebrow">PRM balance</div>
            {ready ? (
              <div className="balance num">
                {data.prm !== null ? <Odometer value={fmt(data.prm, 2)} /> : "–"}
                <small>PRM</small>
              </div>
            ) : (
              <div style={{ margin: "14px 0 10px" }}>
                <Skeleton width={220} height={44} />
              </div>
            )}
            <p className="label">
              {ready && data.eth !== null
                ? `${fmt(data.eth, 4)} Sepolia ETH for gas`
                : "Loading your wallet…"}
            </p>
          </div>
          <div className="coin">
            <img src="/prm-logo.png" alt="PRM" width="64" height="64" />
          </div>
        </div>
        <div className="hero-actions">
          <a className="btn" href={routeHref(action.to)}>
            <ActionIcon size={16} />
            {action.label}
          </a>
          {action.to === "trade" ? (
            <a className="btn secondary" href={routeHref("activity")}>
              Activity
            </a>
          ) : (
            <a className="btn secondary" href={routeHref("trade")}>
              Trade
            </a>
          )}
        </div>
      </section>

      <div className="grid-2">
        <Card
          title="Your status"
          icon={LayoutDashboard}
          action={
            <button
              className="icon-btn"
              onClick={refresh}
              disabled={!ready}
              aria-label="Refresh status"
            >
              <RefreshCw size={16} className={ready ? "" : "spin-icon"} />
            </button>
          }
        >
          {!ready && (
            <div className="list">
              {[0, 1, 2, 3].map((i) => (
                <div className="list-item" key={i}>
                  <Skeleton width={38} height={38} />
                  <div className="list-main">
                    <Skeleton width="45%" height={14} />
                  </div>
                  <Skeleton width={80} height={22} />
                </div>
              ))}
            </div>
          )}

          {ready && (
            <div className="list">
              {buildStatus(data).map(({ key, to, icon: Icon, tone, title, sub, pill }) => (
                <a className="list-item" href={routeHref(to)} key={key}>
                  <span className={`ico ${tone}`}>
                    <Icon size={18} />
                  </span>
                  <span className="list-main">
                    <div className="list-title">{title}</div>
                    <div className="list-sub">{sub}</div>
                  </span>
                  <Pill tone={pill.tone}>{pill.text}</Pill>
                  <ChevronRight size={16} color="var(--text-3)" />
                </a>
              ))}
            </div>
          )}
        </Card>

        <PriceTeaser />
      </div>
    </div>
    </>
  );
}
