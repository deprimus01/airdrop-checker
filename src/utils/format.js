// "5 minutes ago", "3 hours ago", "2 days ago" for a unix timestamp in seconds
export function timeAgo(unixSeconds, nowMs = Date.now()) {
  const seconds = Math.max(0, Math.floor(nowMs / 1000) - unixSeconds);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `${days} d ago`;
}

// Short readable numbers: 1,234.5 or 0.001234
export function formatAmount(value, significant = 4) {
  return Number(value).toLocaleString(undefined, {
    maximumSignificantDigits: significant,
  });
}

// "Today", "Yesterday" or a short date, for grouping activity by day
export function dayLabel(unixSeconds, nowMs = Date.now()) {
  const day = (ms) => {
    const d = new Date(ms);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  };
  const diff = Math.round((day(nowMs) - day(unixSeconds * 1000)) / 86400000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return new Date(unixSeconds * 1000).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: diff > 300 ? "numeric" : undefined,
  });
}
