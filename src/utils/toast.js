// Tiny toast bus: any component can call toast.ok("...") and the ToastHost
// in the layout shows it. No provider or prop passing needed.
const listeners = new Set();
let counter = 0;

function emit(kind, message) {
  counter += 1;
  listeners.forEach((fn) => fn({ id: counter, kind, message }));
}

export const toast = {
  ok: (message) => emit("ok", message),
  err: (message) => emit("err", message),
};

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
