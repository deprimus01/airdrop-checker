import { useState, useCallback } from "react";

// Tracks where a transaction is: waiting for the wallet, pending on-chain,
// or failed at one of those two steps.
export function useTx() {
  const [state, setState] = useState({ phase: null, hash: "", failedAt: null });

  const start = useCallback(() => setState({ phase: "wallet", hash: "", failedAt: null }), []);
  const sent = useCallback((hash) => setState({ phase: "pending", hash, failedAt: null }), []);
  const finish = useCallback(() => setState({ phase: null, hash: "", failedAt: null }), []);
  const fail = useCallback(
    (fallback = "wallet") =>
      setState((s) => ({ phase: null, hash: s.hash, failedAt: s.phase || fallback })),
    [],
  );

  return { ...state, busy: Boolean(state.phase), start, sent, finish, fail };
}
