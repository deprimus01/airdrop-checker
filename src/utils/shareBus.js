// Bus for the share sheet. Any component calls openShare({ amount, account })
// and the ShareSheetHost in the layout opens the sheet.
const listeners = new Set();

export function openShare(payload) {
  listeners.forEach((fn) => fn(payload));
}

export function subscribeShare(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
