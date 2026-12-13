/** Convert between ISO timestamps and the value format of <input type="datetime-local">. */

const pad = (n) => String(n).padStart(2, "0");

/** "2099-08-14T14:30:00Z" -> "2099-08-14T20:00" (in the viewer's own time zone) */
export function toDateTimeLocal(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "2099-08-14T20:00" (viewer's local time) -> ISO string for the API */
export function fromDateTimeLocal(value) {
  return value ? new Date(value).toISOString() : "";
}
