/** Display helpers. Prices are shown in Indian rupees. */

const wholeRupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const withPaise = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

export function formatPrice(value) {
  const amount = Number(value);
  return Number.isInteger(amount) ? wholeRupees.format(amount) : withPaise.format(amount);
}

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** e.g. "Fri, 14 Aug, 8:00 pm" in the viewer's own time zone. */
export function formatEventDate(iso) {
  return dateFormat.format(new Date(iso));
}

const bookedFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** e.g. "12 Dec 2026, 3:30 pm" */
export function formatBookedAt(iso) {
  return bookedFormat.format(new Date(iso));
}
