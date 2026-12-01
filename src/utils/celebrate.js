// Bus for the claim celebration pop-up. Any component calls
// celebrate.show({ amount, account, txHash }, delayMs) and the
// ClaimCelebration host in the layout opens the pop-up.
const listeners = new Set();

export const celebrate = {
  show: (payload, delay = 0) => listeners.forEach((fn) => fn(payload, delay)),
};

export function subscribeCelebrate(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
