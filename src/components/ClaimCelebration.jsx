import { useState, useEffect, useRef, useCallback } from "react";
import { Sparkles, ExternalLink, Lock, ShieldCheck, Share2, X } from "lucide-react";
import { subscribeCelebrate } from "../utils/celebrate";
import { burst } from "../utils/confetti";
import { openShare } from "../utils/shareBus";
import { getNftProof, getNftStatus } from "../utils/nft";
import { routeHref } from "../hooks/useRoute";
import { SEPOLIA } from "../constants";

const short = (address) => (address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "");
const fmt = (n) => Number(n).toLocaleString(undefined, { maximumFractionDigits: 4 });

// Pop-up for a finished claim or mint. kind is "claim" (default), "nft" or "badge".
export default function ClaimCelebration() {
  const [item, setItem] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [canMint, setCanMint] = useState(false);
  const artRef = useRef(null);
  const numRef = useRef(null);
  const kind = item?.kind || "claim";

  useEffect(() => {
    let timer;
    const off = subscribeCelebrate((next, delay) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setLeaving(false);
        setCanMint(false);
        setItem(next);
      }, delay);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);

  const close = useCallback(() => {
    setLeaving(true);
    setTimeout(() => setItem(null), 240);
  }, []);

  useEffect(() => {
    if (!item) return;
    function onKey(event) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [item, close]);

  // Vibration, burst, counting amount (claims) and the NFT offer (claims)
  useEffect(() => {
    if (!item) return;
    const state = { cancelled: false };
    const raf = { id: 0 };
    const type = item.kind || "claim";
    navigator.vibrate?.([18, 40, 28]);

    if (type === "claim") {
      const target = Number(item.amount) || 0;
      const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const start = performance.now();
      const frame = (now) => {
        const k = still ? 1 : Math.min(1, (now - start) / 1200);
        const eased = 1 - Math.pow(1 - k, 3);
        if (numRef.current) {
          numRef.current.textContent = k < 1 ? Math.round(target * eased).toLocaleString() : fmt(target);
        }
        if (k < 1) raf.id = requestAnimationFrame(frame);
      };
      raf.id = requestAnimationFrame(frame);

      (async () => {
        try {
          const eligible = Boolean(getNftProof(item.account));
          const minted = eligible ? (await getNftStatus(item.account)).minted : true;
          if (!state.cancelled) setCanMint(eligible && !minted);
        } catch {
          // Could not read the NFT contract, so just do not offer the mint
        }
      })();
    }

    const when = { claim: 650, nft: 1500, badge: 700 }[type];
    const count = { claim: 44, nft: 40, badge: 26 }[type];
    const burstTimer = setTimeout(() => {
      const el = artRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, count);
    }, when);

    return () => {
      state.cancelled = true;
      cancelAnimationFrame(raf.id);
      clearTimeout(burstTimer);
    };
  }, [item]);

  if (!item) return null;

  const txLink = item.txHash && (
    <a
      className="btn secondary"
      href={`${SEPOLIA.blockExplorerUrls[0]}/tx/${item.txHash}`}
      target="_blank"
      rel="noreferrer"
    >
      <ExternalLink size={14} />
      View transaction
    </a>
  );

  return (
    <div
      className={`ov${leaving ? " out" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={kind === "claim" ? "Airdrop claimed" : kind === "nft" ? "Genesis NFT minted" : "Badge minted"}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="pop">
        {kind === "claim" && (
          <>
            <button className="pop-x" onClick={close} aria-label="Close" autoFocus={!canMint}>
              <X size={16} strokeWidth={2.4} />
            </button>
            <div className="coin3d" ref={artRef}>
              <img src="/prm-logo.png" alt="" width="96" height="96" />
            </div>
            <h2 className="pop-title">Airdrop claimed</h2>
            <div className="pop-amt">
              <span ref={numRef}>0</span> <small>PRM</small>
            </div>
            <p className="pop-meta">Sent to {short(item.account)}</p>
            <div className="pop-actions">
              {canMint && (
                <a className="btn" href={routeHref("collect")} onClick={close} autoFocus>
                  <Sparkles size={18} />
                  Mint your Genesis NFT
                </a>
              )}
              <div className="pop-links">
                <button
                  className="pop-link"
                  onClick={() => openShare({ amount: Number(item.amount) || 0, account: item.account })}
                >
                  <Share2 size={14} />
                  Share
                </button>
                {item.txHash && <i aria-hidden="true" />}
                {item.txHash && (
                  <a
                    className="pop-link"
                    href={`${SEPOLIA.blockExplorerUrls[0]}/tx/${item.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <ExternalLink size={14} />
                    View transaction
                  </a>
                )}
              </div>
            </div>
          </>
        )}

        {kind === "nft" && (
          <>
            <div className="nftc" ref={artRef}>
              <div className="nft-in">
                <div className="nft-face back">
                  <img src="/prm-logo.png" alt="" />
                </div>
                <div className="nft-face front">
                  {item.image ? (
                    <img className="nft-art" src={item.image} alt={item.name || "Genesis NFT"} />
                  ) : (
                    <>
                      <img src="/prm-logo.png" alt="" />
                      <div className="gn">GENESIS</div>
                      {item.tokenId ? <div className="gid">#{item.tokenId}</div> : null}
                    </>
                  )}
                </div>
              </div>
            </div>
            <h2 className="pop-title">Genesis NFT minted</h2>
            <p className="pop-meta">{item.name || "Primus Genesis"} is yours</p>
            <div className="pop-actions">
              <button className="btn" onClick={close} autoFocus>
                <Sparkles size={18} />
                View my NFT
              </button>
              {txLink && <div className="pop-row">{txLink}</div>}
            </div>
          </>
        )}

        {kind === "badge" && (
          <>
            <div className="seal" ref={artRef}>
              <i />
              <ShieldCheck size={46} />
              <span>CLAIMER</span>
            </div>
            <h2 className="pop-title">Badge minted</h2>
            <p className="pop-meta">Airdrop Claimer Badge</p>
            <div className="chip">
              <Lock size={14} />
              Soulbound, cannot be transferred
            </div>
            <div className="pop-actions">
              <button className="btn" onClick={close} autoFocus>
                Done
              </button>
              {txLink && <div className="pop-row">{txLink}</div>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
