import { useState, useEffect, useRef } from "react";
import { Share2, Download, Send, Copy, Check } from "lucide-react";
import { subscribeShare } from "../utils/shareBus";
import { drawShareCard } from "../utils/shareCard";
import { runShare, shareText } from "../utils/share";
import { friendlyError } from "../utils/errors";
import { toast } from "../utils/toast";

function Sheet({ item, onClose }) {
  const [showAddress, setShowAddress] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState("");
  const canvasRef = useRef(null);
  const address = showAddress ? item.account : null;

  function close() {
    setLeaving(true);
    setTimeout(onClose, 250);
  }

  // Draw the card preview, again whenever the address switch changes
  useEffect(() => {
    drawShareCard(canvasRef.current, { amount: item.amount, address }).catch(() => {});
  }, [item.amount, address]);

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  async function act(action) {
    setBusy(action);
    try {
      const result = await runShare(action, { amount: item.amount, address });
      if (result === "copied") {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
        toast.ok(action === "copy" ? "Text copied" : "Sharing is not available here, so the text was copied");
      } else if (result === "done") {
        toast.ok(action === "save" ? "Image saved" : action === "x" ? "Image saved. Attach it to your post." : "Shared");
        if (action !== "copy") close();
      }
    } catch (err) {
      toast.err(friendlyError(err, "Could not share. Please try again."));
    } finally {
      setBusy("");
    }
  }

  const actions = [
    ["native", Share2, "Share…"],
    ["save", Download, "Save image"],
    ["x", Send, "Post on X"],
    ["copy", copied ? Check : Copy, copied ? "Copied" : "Copy text"],
  ];

  return (
    <div
      className={`ov sheet-ov share-ov${leaving ? " out" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Share your claim"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="share-sheet">
        <div className="share-grab">
          <i />
        </div>
        <h2>Share your claim</h2>
        <canvas ref={canvasRef} className="share-canvas" aria-label="Preview of your share card" />
        <div className="share-msg">{shareText(item.amount)}</div>
        <div className="share-toggle">
          <span>Show my wallet address on the card</span>
          <button
            className={`sw${showAddress ? " on" : ""}`}
            role="switch"
            aria-checked={showAddress}
            aria-label="Show my wallet address on the card"
            onClick={() => setShowAddress((v) => !v)}
          />
        </div>
        {actions.map(([id, Icon, label], i) => (
          <button
            key={id}
            className="share-act"
            style={{ "--i": i + 1 }}
            disabled={Boolean(busy)}
            onClick={() => act(id)}
          >
            <span className="share-ic">
              <Icon size={20} />
            </span>
            {busy === id ? "Working…" : label}
          </button>
        ))}
      </div>
    </div>
  );
}

// Opens when something calls openShare({ amount, account })
export default function ShareSheetHost() {
  const [item, setItem] = useState(null);
  useEffect(() => subscribeShare(setItem), []);
  return item ? <Sheet item={item} onClose={() => setItem(null)} /> : null;
}
