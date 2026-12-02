import { ErrorNote } from "./ui";
import { friendlyError } from "../utils/errors";
import { useState, useEffect } from "react";
import { celebrate } from "../utils/celebrate";
import { useTx } from "../hooks/useTx";
import TxSteps from "./TxSteps";
import { Sparkles, CheckCircle2, ExternalLink } from "lucide-react";
import {
  getNftProof,
  getNftStatus,
  findTokenId,
  getNftMetadata,
  mintNft,
} from "../utils/nft";
import { NFT_ADDRESS } from "../constants";

const LOAD_ERROR = "Could not read the NFT contract.";

export default function NftSection({ account, onState }) {
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [status, setStatus] = useState({ supply: 0, max: 0, minted: false });
  const [nft, setNft] = useState(null); // { tokenId, name, image }
  const tx = useTx();
  const [reload, setReload] = useState(0);
  const [txHash, setTxHash] = useState("");
  const [error, setError] = useState("");

  async function showNft(tokenId) {
    try {
      const meta = await getNftMetadata(tokenId);
      setNft({ tokenId, ...meta });
      return { tokenId, ...meta };
    } catch {
      // Metadata is a nice extra, so a failure here is not fatal
      const fallback = { tokenId, name: `Primus Genesis #${tokenId}`, image: "" };
      setNft(fallback);
      return fallback;
    }
  }

  // Load status whenever the connected wallet changes
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setNft(null);
    setTxHash("");

    (async () => {
      const isAllowed = Boolean(getNftProof(account));
      try {
        const s = await getNftStatus(account);
        if (cancelled) return;
        setAllowed(isAllowed);
        setStatus(s);

        if (s.minted) {
          const tokenId = await findTokenId(account);
          if (!cancelled && tokenId) await showNft(tokenId);
        }
      } catch {
        if (!cancelled) setError(LOAD_ERROR);
      }
      if (!cancelled) setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [account, reload]);

  useEffect(() => {
    if (!loading) onState?.(status.minted);
  }, [loading, status.minted, onState]);

  async function handleMint() {
    setError("");
    tx.start();
    try {
      const { hash, tokenId } = await mintNft(account, tx.sent);
      tx.finish();
      setTxHash(hash);
      setStatus((s) => ({ ...s, minted: true, supply: s.supply + 1 }));
      // Give the artwork up to 2.5 seconds to load so the reveal can show it
      const info = tokenId
        ? await Promise.race([showNft(tokenId), new Promise((r) => setTimeout(() => r(null), 2500))])
        : null;
      celebrate.show({ kind: "nft", account, txHash: hash, tokenId, name: info?.name, image: info?.image });
    } catch (err) {
      tx.fail();
      if (err.code === "ACTION_REJECTED" || err.info?.error?.code === 4001) {
        setError("You rejected the transaction.");
      } else if (err.revert?.name === "AlreadyMinted") {
        setStatus((s) => ({ ...s, minted: true }));
        setError("This wallet has already minted.");
      } else if (err.revert?.name === "InvalidProof") {
        setError(
          "Invalid proof. The NFT allowlist may not match the contract.",
        );
      } else if (err.revert?.name === "SoldOut") {
        setError("The collection is sold out.");
      } else {
        setError(friendlyError(err));
      }
    }
    
  }

  return (
    <div className="card nft-card">
      <div className="row">
        <span className="label nft-title">
          <Sparkles size={16} />
          Primus Genesis NFT
        </span>
        {!loading && (
          <span className="label">
            {status.supply} / {status.max} minted
          </span>
        )}
      </div>

      {loading && <p className="nft-note">Checking the NFT allowlist…</p>}

      {!loading && !allowed && !status.minted && (
        <p className="nft-note">This wallet is not on the NFT allowlist.</p>
      )}

      {!loading && allowed && !status.minted && (
        tx.phase || tx.failedAt ? (
          <TxSteps tx={tx} message={error} onRetry={handleMint} />
        ) : (
          <button className="btn nft-btn" onClick={handleMint}>
            <Sparkles size={18} />
            Mint your free NFT
          </button>
        )
      )}

      {!loading && status.minted && (
        <div className="nft-minted">
          <div className="net ok">
            <CheckCircle2 size={16} />
            NFT minted
          </div>
          {nft && (
            <div className="nft-preview">
              {nft.image && (
                <img className="nft-img" src={nft.image} alt={nft.name} />
              )}
              <strong>{nft.name}</strong>
            </div>
          )}
          {txHash && (
            <a
              className="tx-link"
              href={`https://sepolia.etherscan.io/tx/${txHash}`}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={14} />
              View transaction
            </a>
          )}
          {!nft && (
            <a
              className="tx-link"
              href={`https://sepolia.etherscan.io/address/${NFT_ADDRESS}`}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={14} />
              View the contract
            </a>
          )}
        </div>
      )}

      {error && !tx.failedAt && (
        error === LOAD_ERROR ? (
          <ErrorNote onRetry={() => setReload((r) => r + 1)}>{error}</ErrorNote>
        ) : (
          <div className="error">{error}</div>
        )
      )}
    </div>
  );
}
