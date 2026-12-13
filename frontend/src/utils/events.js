/** Event categories and availability rules shared by the UI. */

export const CATEGORIES = [
  { value: "concert", label: "Concert", color: "#3b3bf0" },
  { value: "conference", label: "Conference", color: "#0b7a7a" },
  { value: "sports", label: "Sports", color: "#c2410c" },
  { value: "theatre", label: "Theatre", color: "#9333b4" },
];

export function categoryInfo(value) {
  return CATEGORIES.find((c) => c.value === value) ?? { value, label: value, color: "#14162b" };
}

/** Show a "running out" warning at or below this many seats. */
const LOW_SEATS = 10;

/**
 * What the user can do with an event right now.
 * `now` is a parameter so the "already started" rule stays correct (and testable)
 * even if the page was loaded before the start time.
 */
export function availability(event, now = Date.now()) {
  if (event.has_started || new Date(event.date_time).getTime() <= now) {
    return { state: "started", canBook: false, label: "Started" };
  }
  if (event.seats_available === 0) {
    return { state: "soldout", canBook: false, label: "Sold out" };
  }
  if (event.seats_available <= LOW_SEATS) {
    return { state: "low", canBook: true, label: `Only ${event.seats_available} left` };
  }
  return { state: "open", canBook: true, label: `${event.seats_available} seats left` };
}
