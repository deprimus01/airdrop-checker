import { Skeleton } from "./components/ui";
import { friendlyError } from "./utils/errors";
import { useState, useEffect, lazy, Suspense } from "react";
import { BrowserProvider } from "ethers";
import { checkEligibility } from "./utils/checkEligibility";
import { hasClaimed, claimTokens } from "./utils/airdrop";
import { SEPOLIA, LOW_GAS_ETH } from "./constants";
import { useGasBalance } from "./hooks/useGasBalance";
import { celebrate } from "./utils/celebrate";
import { useTx } from "./hooks/useTx";
import { hasSeenIntro, markIntroSeen } from "./utils/intro";
import IntroStory from "./components/IntroStory";
import { useRoute } from "./hooks/useRoute";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
const ClaimPage = lazy(() => import("./pages/ClaimPage"));
const CollectPage = lazy(() => import("./pages/CollectPage"));
const TradePage = lazy(() => import("./pages/TradePage"));
const StakePage = lazy(() => import("./pages/StakePage"));
const ActivityPage = lazy(() => import("./pages/ActivityPage"));

const DISCONNECT_KEY = "manuallyDisconnected";

// localStorage can throw in some privacy modes, so wrap it safely
function readFlag() {
  try {
    return localStorage.getItem(DISCONNECT_KEY) === "true";
  } catch {
    return false;
  }
}

function writeFlag(value) {
  try {
    if (value) localStorage.setItem(DISCONNECT_KEY, "true");
    else localStorage.removeItem(DISCONNECT_KEY);
  } catch {
    /* ignore */
  }
}

// Shown for a moment while a page loads for the first time
function PageFallback() {
  return (
    <div className="stack" aria-busy="true">
      <Skeleton width="40%" height={30} />
      <Skeleton width="100%" height={120} />
      <Skeleton width="100%" height={120} />
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | checking | done
  const [result, setResult] = useState(null);
  const [claimed, setClaimed] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState("");
  const claimTx = useTx();
  const [introOpen, setIntroOpen] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [stampedFor, setStampedFor] = useState("");

  const hasWallet = Boolean(window.ethereum);
  const onSepolia = chainId?.toLowerCase() === SEPOLIA.chainId;
  const gasEth = useGasBalance(account, onSepolia);

  async function connectWallet() {
    setError("");

    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      writeFlag(false);
      setAccount(accounts[0]);
    } catch (err) {
      if (err.code === "ACTION_REJECTED" || err.info?.error?.code === 4001) {
        setError("You rejected the connection request.");
      } else if (err.code === -32002) {
        setError("A MetaMask request is already open. Check your wallet.");
      } else {
        setError(friendlyError(err));
      }
    }
  }

  async function switchWallet() {
    setError("");
    try {
      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
      const accounts = await window.ethereum.request({
        method: "eth_accounts",
      });
      setAccount(accounts[0] || null);
    } catch (err) {
      if (err.code === 4001) {
        setError("You cancelled the wallet switch.");
      } else {
        setError(friendlyError(err, err.message));
      }
    }
  }

  function disconnectWallet() {
    writeFlag(true);
    setError("");
    setAccount(null);
  }

  async function switchToSepolia() {
    setError("");
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA.chainId }],
      });
    } catch (err) {
      if (err.code === 4902) {
        try {
          await window.ethereum.request({
            method: "wallet_addEthereumChain",
            params: [SEPOLIA],
          });
        } catch (addErr) {
          setError(friendlyError(addErr, addErr.message));
        }
      } else if (err.code === 4001) {
        setError("You cancelled the network switch.");
      } else {
        setError(friendlyError(err, err.message));
      }
    }
  }

  async function handleClaim() {
    setClaimError("");
    claimTx.start();
    setClaiming(true);
    try {
      const hash = await claimTokens(account, claimTx.sent);
      claimTx.finish();
      setTxHash(hash);
      setClaimed(true);
      setStampedFor(account);
      // The ticket stamp lands first, then the pop-up opens
      celebrate.show({ amount: Number(result?.amount), account, txHash: hash }, 900);
    } catch (err) {
      claimTx.fail();
      if (err.code === "ACTION_REJECTED" || err.info?.error?.code === 4001) {
        setClaimError("You rejected the transaction.");
      } else if (err.revert?.name === "AlreadyClaimed") {
        setClaimed(true);
        setClaimError("This wallet has already claimed.");
      } else if (err.revert?.name === "InvalidProof") {
        setClaimError(
          "Invalid proof. The allowlist may not match the deployed contract.",
        );
      } else {
        setClaimError(friendlyError(err));
      }
    }
    setClaiming(false);
  }

  // Auto-reconnect on page load if the site was already approved
  useEffect(() => {
    if (!window.ethereum || readFlag()) return;

    window.ethereum
      .request({ method: "eth_accounts" })
      .then((accounts) => {
        if (accounts.length > 0) setAccount(accounts[0]);
      })
      .catch(() => {});
  }, []);

  // Read the current network whenever the account changes
  useEffect(() => {
    if (!account) {
      setChainId(null);
      return;
    }
    window.ethereum
      .request({ method: "eth_chainId" })
      .then(setChainId)
      .catch((err) => setError(friendlyError(err, err.message)));
  }, [account]);

  // Check eligibility, then ask the contract if this wallet already claimed
  useEffect(() => {
    setTxHash("");
    setClaimed(false);

    if (!account || !onSepolia) {
      setStatus("idle");
      setResult(null);
      return;
    }

    let cancelled = false;
    setStatus("checking");

    (async () => {
      const eligibility = checkEligibility(account);
      let alreadyClaimed = false;

      if (eligibility.eligible) {
        try {
          alreadyClaimed = await hasClaimed(account);
        } catch {
          if (!cancelled) {
            setError("Could not read the claim status from the contract.");
          }
        }
      }

      if (cancelled) return;
      setResult(eligibility);
      setClaimed(alreadyClaimed);
      setStatus("done");
    })();

    // If the account changes mid-check, ignore the stale result
    return () => {
      cancelled = true;
    };
  }, [account, onSepolia]);

  // Listen for account and network changes in MetaMask
  useEffect(() => {
    if (!window.ethereum) return;

    function handleAccountsChanged(accounts) {
      setAccount(accounts.length > 0 ? accounts[0] : null);
    }

    function handleChainChanged(newChainId) {
      setChainId(newChainId);
    }

    // Brave and some wallet extensions wrap window.ethereum in a Proxy, and
    // reading .on can throw there. If that happens, poll instead of crashing.
    let unsubscribe = null;
    let timer = null;

    try {
      const eth = window.ethereum;
      eth.on("accountsChanged", handleAccountsChanged);
      eth.on("chainChanged", handleChainChanged);
      unsubscribe = () => {
        try {
          eth.removeListener("accountsChanged", handleAccountsChanged);
          eth.removeListener("chainChanged", handleChainChanged);
        } catch {
          // Nothing to clean up
        }
      };
    } catch {
      timer = setInterval(async () => {
        try {
          const accounts = await window.ethereum.request({ method: "eth_accounts" });
          handleAccountsChanged(accounts);
          const id = await window.ethereum.request({ method: "eth_chainId" });
          handleChainChanged(id);
        } catch {
          // Try again on the next tick
        }
      }, 3000);
    }

    return () => {
      if (unsubscribe) unsubscribe();
      if (timer) clearInterval(timer);
    };
  }, []);

  // The intro opens for visitors who have never connected a wallet. Giving the
  // wallet a moment to reconnect first means returning visitors never see it.
  useEffect(() => {
    if (account) {
      markIntroSeen();
      return;
    }
    if (hasSeenIntro()) return;
    const timer = setTimeout(() => setIntroOpen(true), 900);
    return () => clearTimeout(timer);
  }, [account]);

  // Fetch the other pages quietly once the app is idle, so tapping a tab is instant
  useEffect(() => {
    const timer = setTimeout(() => {
      import("./pages/ClaimPage");
      import("./pages/CollectPage");
      import("./pages/TradePage");
      import("./pages/ActivityPage");
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  function closeIntro() {
    markIntroSeen();
    setIntroOpen(false);
  }

  const wallet = {
    hasWallet,
    account,
    onSepolia,
    connect: connectWallet,
    switchWallet,
    disconnect: disconnectWallet,
    switchToSepolia,
  };

  const claim = {
    status,
    result,
    claimed,
    claiming,
    txHash,
    account,
    stamped: stampedFor === account,
    tx: claimTx,
    error: claimError,
    onClaim: handleClaim,
  };

  return (
    <>
    <Layout
      route={route}
      wallet={wallet}
      error={error}
      onDismissError={() => setError("")}
      onShowIntro={() => setIntroOpen(true)}
      lowGas={Boolean(account) && onSepolia && gasEth !== null && gasEth < LOW_GAS_ETH}
    >
      <Suspense fallback={<PageFallback />}>
        {route === "home" && <HomePage wallet={wallet} claim={claim} />}
      {route === "claim" && <ClaimPage wallet={wallet} claim={claim} />}
      {route === "collect" && <CollectPage wallet={wallet} claim={claim} />}
      {route === "trade" && <TradePage wallet={wallet} />}
      {route === "stake" && <StakePage wallet={wallet} />}
      {route === "activity" && <ActivityPage wallet={wallet} />}
      </Suspense>
    </Layout>
    <IntroStory
      open={introOpen}
      hasWallet={hasWallet}
      connected={Boolean(account)}
      onConnect={connectWallet}
      onClose={closeIntro}
    />
    </>
  );
}
