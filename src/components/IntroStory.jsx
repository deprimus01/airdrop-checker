import { useState, useEffect, useRef } from "react";
import { Wallet } from "lucide-react";

const SLIDES = [
  {
    title: "Connect your wallet",
    text: "Link MetaMask and switch to the Sepolia test network. It is free and takes a few seconds.",
    art: (
      <div className="intro-coin">
        <img src="/prm-logo.png" alt="" />
        <div className="intro-wallet">
          <Wallet size={20} />
        </div>
      </div>
    ),
  },
  {
    title: "Claim your PRM",
    text: "If your wallet is on the list, your tokens are waiting. One tap, one confirmation.",
    art: (
      <div className="mini-ticket">
        <div className="mt-label">Launch airdrop</div>
        <div className="mt-amount">Your PRM</div>
        <div className="mt-perf" />
        <div className="mt-go">Claim</div>
      </div>
    ),
  },
  {
    title: "Mint your NFT",
    text: "Claimers can also mint a free Genesis NFT and a soulbound badge. Collect them both.",
    art: (
      <div className="mini-nft">
        <img src="/prm-logo.png" alt="" />
        <b>GENESIS</b>
      </div>
    ),
  },
];

function Sheet({ hasWallet, connected, onConnect, onClose }) {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const slidesRef = useRef(null);
  const last = SLIDES.length - 1;

  function close() {
    setLeaving(true);
    setTimeout(onClose, 240);
  }

  function go(to) {
    const el = slidesRef.current;
    if (el) el.scrollTo({ left: to * el.clientWidth, behavior: "smooth" });
  }

  function next() {
    if (index < last) return go(index + 1);
    if (hasWallet && !connected) onConnect();
    close();
  }

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight" && index < last) go(index + 1);
      if (event.key === "ArrowLeft" && index > 0) go(index - 1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const finalLabel = hasWallet && !connected ? "Connect wallet" : "Got it";

  return (
    <div
      className={`ov sheet-ov${leaving ? " out" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="How it works"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="intro">
        <div className="intro-top">
          <span className="intro-step">
            Step {index + 1} of {SLIDES.length}
          </span>
          <button className="btn ghost sm" onClick={close}>
            Skip
          </button>
        </div>
        <div
          className="slides"
          ref={slidesRef}
          onScroll={(event) => {
            const el = event.currentTarget;
            setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
        >
          {SLIDES.map((slide) => (
            <div className="slide" key={slide.title}>
              <div className="intro-art">{slide.art}</div>
              <h2>{slide.title}</h2>
              <p>{slide.text}</p>
            </div>
          ))}
        </div>
        <div className="intro-bottom">
          <div className="dots" aria-hidden="true">
            {SLIDES.map((slide, i) => (
              <i key={slide.title} className={i === index ? "on" : ""} />
            ))}
          </div>
          <button className="btn" onClick={next} autoFocus>
            {index === last ? finalLabel : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

// First-visit story: three swipeable slides in a glass bottom sheet
export default function IntroStory({ open, ...props }) {
  return open ? <Sheet {...props} /> : null;
}
