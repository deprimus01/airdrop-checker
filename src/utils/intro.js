// Remembers on this device that the intro was shown, or that a wallet connected.
const KEY = "primus-intro-seen";

export function hasSeenIntro() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    // Storage is blocked, so do not nag on every visit
    return true;
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    // Ignore: the intro may show again next visit
  }
}
