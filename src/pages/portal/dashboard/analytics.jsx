export const palette = ["#0c365f", "#00a9c8", "#2cb7ed", "#ed9d21", "#dc5268"];
const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const showDate = (value) =>
  value ? dateFormat.format(new Date(value)) : "—";
export const decimal = (value, places = 1) =>
  value.toLocaleString("id-ID", { maximumFractionDigits: places });

export function countsBy(list, property) {
  const counts = new Map();
  for (const row of list) {
    const key = row[property] || "Lainnya";
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}
