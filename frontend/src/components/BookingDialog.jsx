import { useState } from "react";
import { Link } from "react-router-dom";
import { bookTickets } from "../api/events";
import { errorMessage } from "../api/client";
import { categoryInfo } from "../utils/events";
import { formatEventDate, formatPrice } from "../utils/format";
import Modal from "./Modal";
import { primaryButton } from "./ui";

/**
 * Modal for choosing how many tickets to book.
 * `onClose(refresh)` - refresh is true when the list should be reloaded (a booking
 * happened, or the server rejected one because the event changed under the user).
 */
export default function BookingDialog({ event, onClose, onBooked }) {
  const max = event.seats_available;
  const [value, setValue] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState(null);
  const [stale, setStale] = useState(false); // a failed attempt means the list may be out of date

  const isWhole = /^\d+$/.test(value.trim());
  const tickets = isWhole ? Number(value) : NaN;
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= max;
  const category = categoryInfo(event.category);

  const close = (refresh) => onClose(refresh);
  // Dismissing after a booking (or a rejected attempt) must refresh the list behind us.
  const dirty = booking !== null || stale;

  const step = (delta) => setValue(String(Math.min(max, Math.max(1, (valid ? tickets : 1) + delta))));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!valid || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const result = await bookTickets(event.id, tickets);
      setBooking(result);
      onBooked?.(result);
    } catch (err) {
      setError(errorMessage(err));
      setStale(true);
    } finally {
      setSubmitting(false);
    }
  }

  const stepper =
    "grid size-11 place-items-center rounded-full border border-line bg-white text-xl font-semibold " +
    "hover:border-ink disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <Modal labelledBy="booking-title" onClose={() => close(dirty)}>
      {booking ? (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="grid size-12 place-items-center rounded-full bg-mint text-2xl text-white" aria-hidden="true">
                ✓
              </p>
              <h2 id="booking-title" className="font-display text-3xl font-bold">
                You’re booked
              </h2>
              <p className="text-muted">
                {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} for{" "}
                <span className="font-semibold text-ink">{event.name}</span>, {formatPrice(booking.total_price)} in total.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/bookings" onClick={() => close(true)} className={primaryButton}>
                View my bookings
              </Link>
              <button
                type="button"
                onClick={() => close(true)}
                className="rounded-full border border-line px-6 py-3 font-semibold hover:border-ink"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div className="space-y-1">
              <p className="text-sm font-semibold" style={{ color: category.color }}>
                {category.label}
              </p>
              <h2 id="booking-title" className="font-display text-3xl font-bold leading-tight">
                Book tickets
              </h2>
              <p className="font-semibold">{event.name}</p>
              <p className="text-sm text-muted">
                {event.venue}, {formatEventDate(event.date_time)}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="ticket-count" className="block text-sm font-semibold">
                Number of tickets
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className={stepper}
                  aria-label="Remove one ticket"
                  disabled={!valid || tickets <= 1}
                  onClick={() => step(-1)}
                >
                  −
                </button>
                <input
                  id="ticket-count"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={max}
                  step={1}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  aria-invalid={!valid}
                  aria-describedby="ticket-help"
                  className="w-24 rounded-lg border border-line px-3 py-2.5 text-center text-lg font-semibold aria-[invalid=true]:border-danger"
                />
                <button
                  type="button"
                  className={stepper}
                  aria-label="Add one ticket"
                  disabled={valid && tickets >= max}
                  onClick={() => step(1)}
                >
                  +
                </button>
              </div>
              <p id="ticket-help" className={`text-sm ${valid ? "text-muted" : "font-medium text-danger"}`}>
                {valid ? `${max} ${max === 1 ? "seat" : "seats"} available` : `Enter a whole number from 1 to ${max}.`}
              </p>
            </div>

            <div className="flex items-baseline justify-between rounded-xl bg-paper px-4 py-3">
              <span className="text-sm text-muted">
                {formatPrice(event.ticket_price)} each
              </span>
              <span className="font-display text-2xl font-bold" data-testid="total">
                {valid ? formatPrice(Number(event.ticket_price) * tickets) : "–"}
              </span>
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => close(stale)}
                className="rounded-full border border-line px-6 py-3 font-semibold hover:border-ink"
              >
                Cancel
              </button>
              <button type="submit" disabled={!valid || submitting} className={primaryButton}>
                {submitting ? "Booking…" : valid ? `Book ${tickets} ${tickets === 1 ? "ticket" : "tickets"}` : "Book"}
              </button>
            </div>
          </form>
      )}
    </Modal>
  );
}
