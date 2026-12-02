import { friendlyError } from "../utils/errors";
import { useState } from "react";
import { getAddress } from "ethers";
import { Coins, CheckCircle2, Copy, Check, ChevronDown } from "lucide-react";
import { TOKEN_ADDRESS, TOKEN_LOGO_URL } from "../constants";

const ADDRESS = getAddress(TOKEN_ADDRESS);

// The values to type into a wallet by hand, for wallets that refuse the
// wallet_watchAsset request (some mobile wallets do not accept custom test tokens)
const MANUAL_DETAILS = [
  { key: "network", label: "Network", value: "Sepolia" },
  { key: "address", label: "Contract address", value: ADDRESS, mono: true },
  { key: "symbol", label: "Symbol", value: "PRM" },
  { key: "decimals", label: "Decimals", value: "18" },
];

// Adds PRM to the wallet (wallet_watchAsset). `canAdd` is true only when a
// wallet is connected on Sepolia, because the wallet adds the token to
// whichever network is active. A "Wallet won't add it?" panel gives the
// details to add the token by hand.
export default function AddTokenButton({ canAdd }) {
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");
  const [showManual, setShowManual] = useState(!canAdd);
  const [copied, setCopied] = useState("");

  async function handleAdd() {
    setError("");
    try {
      const ok = await window.ethereum.request({
        method: "wallet_watchAsset",
        params: {
          type: "ERC20",
          options: {
            address: ADDRESS,
            symbol: "PRM",
            decimals: 18,
            image: TOKEN_LOGO_URL,
          },
        },
      });
      // false means the request was dismissed
      setAdded(Boolean(ok));
    } catch (err) {
      if (err.code === 4001) {
        setError("You dismissed the request.");
      } else {
        setError(friendlyError(err));
        setShowManual(true);
      }
    }
  }

  async function copy(item) {
    try {
      await navigator.clipboard.writeText(item.value);
      setCopied(item.key);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      // Clipboard access can be blocked; the value stays visible to copy by hand
    }
  }

  return (
    <div>
      {canAdd && (
        <button className="btn secondary" onClick={handleAdd}>
          <Coins size={16} />
          Add PRM to wallet
        </button>
      )}
      {added && (
        <div className="net ok reg-state">
          <CheckCircle2 size={14} />
          PRM added to your wallet
        </div>
      )}
      {error && <div className="error">{error}</div>}

      {canAdd && (
        <button
          className="manual-toggle"
          onClick={() => setShowManual((v) => !v)}
          aria-expanded={showManual}
        >
          Wallet won't add it?
          <ChevronDown size={14} className={showManual ? "flip" : ""} />
        </button>
      )}

      {showManual && (
        <div className="card manual-add">
          <p className="nft-note" style={{ marginBottom: 8 }}>
            In your wallet, switch to Sepolia, choose Add token (or Import
            token), then enter:
          </p>
          {MANUAL_DETAILS.map((item) => (
            <div className="row" key={item.key}>
              <span className="label">{item.label}</span>
              <span className="manual-value">
                <span className={item.mono ? "mono" : ""}>{item.value}</span>
                {item.key !== "network" && (
                  <button
                    className="copy-btn"
                    onClick={() => copy(item)}
                    aria-label={`Copy ${item.label}`}
                  >
                    {copied === item.key ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
