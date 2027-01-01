const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDate(value) {
  if (!value) return "—";
  const text = String(value);
  const dayFirst = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dayFirst) return `${Number(dayFirst[1])} ${MONTHS[Number(dayFirst[2]) - 1]} ${dayFirst[3]}`;
  const isoDate = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDate) return `${Number(isoDate[3])} ${MONTHS[Number(isoDate[2]) - 1]} ${isoDate[1]}`;
  const timestamp = /^\d{10,13}$/.test(text)
    ? new Date(Number(text) * (text.length === 10 ? 1000 : 1))
    : new Date(text);
  if (!Number.isNaN(timestamp.getTime())) {
    return new Intl.DateTimeFormat("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(timestamp);
  }
  return text;
}

export function formatTime(value) {
  if (!value) return "—";
  const text = String(value);
  const match = text.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return text;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? "PM" : "AM"}`;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const text = String(value);
  const date = /^\d{10,13}$/.test(text)
    ? new Date(Number(text) * (text.length === 10 ? 1000 : 1))
    : new Date(text);
  if (Number.isNaN(date.getTime())) return text;
  return new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatBudget(value) {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount) ? `BDT ${amount.toLocaleString("en-AU")}` : String(value);
}

/** How long ago something happened: "5 minutes", "3 hours", "2 days". */
export function timeSince(value, now = Date.now()) {
  const minutes = Math.max(0, Math.floor((now - new Date(value)) / 60_000));
  const [count, unit] = minutes < 60 ? [minutes, "minute"]
    : minutes < 1440 ? [Math.floor(minutes / 60), "hour"] : [Math.floor(minutes / 1440), "day"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}
