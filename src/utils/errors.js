// Turns wallet and network errors into short messages a visitor can act on.
// Pass a fallback to use for errors we do not recognise; without one a generic
// message is shown and the original error is logged for debugging.
export function friendlyError(err, fallback) {
  const code = err?.code;
  const text = `${err?.shortMessage || ""} ${err?.message || ""}`.toLowerCase();

  if (code === "ACTION_REJECTED" || err?.info?.error?.code === 4001 || text.includes("user rejected")) {
    return "You rejected the request in your wallet.";
  }
  if (code === "INSUFFICIENT_FUNDS" || text.includes("insufficient funds")) {
    return "Not enough Sepolia ETH to pay for gas. Get some from a faucet, then try again.";
  }
  if (code === "NONCE_EXPIRED" || code === "REPLACEMENT_UNDERPRICED") {
    return "Your wallet has another transaction waiting. Let it finish, then try again.";
  }
  if (
    code === "NETWORK_ERROR" ||
    code === "TIMEOUT" ||
    code === "SERVER_ERROR" ||
    text.includes("failed to fetch") ||
    text.includes("network request failed") ||
    text.includes("timeout")
  ) {
    return "Network problem. Check your connection and try again.";
  }
  if (fallback) return fallback;
  console.error(err);
  return "Something went wrong. Please try again.";
}
