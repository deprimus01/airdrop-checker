import { useState, useEffect } from "react";
import { JsonRpcProvider, formatEther } from "ethers";
import { SEPOLIA } from "../constants";

const provider = new JsonRpcProvider(SEPOLIA.rpcUrls[0]);

// The wallet's Sepolia ETH, as a number, or null until it is known. It is read
// again when the visitor returns to the tab (for example from a faucet) and
// every 30 seconds.
export function useGasBalance(account, enabled) {
  const [state, setState] = useState({ account: null, eth: null });

  useEffect(() => {
    if (!account || !enabled) return;
    let cancelled = false;
    const load = () =>
      provider
        .getBalance(account)
        .then((wei) => {
          if (!cancelled) setState({ account, eth: Number(formatEther(wei)) });
        })
        .catch(() => {
          // Keep the last known value if the network is busy
        });
    load();
    window.addEventListener("focus", load);
    const timer = setInterval(load, 30000);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", load);
      clearInterval(timer);
    };
  }, [account, enabled]);

  return state.account === account ? state.eth : null;
}
