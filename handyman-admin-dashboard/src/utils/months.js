const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12" -> "Dec 2026" */
export const monthName = (key) => `${SHORT[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`;
