import { useState } from "react";
import { addSeats } from "../api/events";
import { errorMessage } from "../api/client";
import Modal from "./Modal";
import { primaryButton, textInput } from "./ui";

/** Admin dialog: increase an event's seats. `onSaved(updatedEvent, seatsAdded)` on success. */
export default function AddSeatsDialog({ event, onClose, onSaved }) {
  const [value, setValue] = useState("");
  const [showError, setShowError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const valid = /^\d+$/.test(value.trim()) && Number(value) >= 1;
  const seats = valid ? Number(value) : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!valid) {
      setShowError(true);
      return;
    }
    setSubmitting(true);
    try {
      const updated = await addSeats(event.id, seats);
      onSaved(updated, seats);
    } catch (err) {
      setServerError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <Modal labelledBy="seats-title" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div className="space-y-1">
          <h2 id="seats-title" className="font-display text-3xl font-bold leading-tight">
            Add seats
          </h2>
          <p className="font-semibold">{event.name}</p>
          <p className="text-sm text-muted">{event.seats_available} seats available now</p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="seats-to-add" className="block text-sm font-semibold">
            Seats to add
          </label>
          <input
            id="seats-to-add"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={showError && !valid}
            aria-describedby="seats-help"
            className={textInput}
          />
          <p id="seats-help" className={`text-sm ${showError && !valid ? "font-medium text-danger" : "text-muted"}`}>
            {showError && !valid
              ? "Enter a whole number of 1 or more."
              : valid
                ? `New total: ${event.seats_available + seats}`
                : "Bookings already made are not affected."}
          </p>
        </div>

        {serverError && (
          <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            {serverError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-full border border-line px-6 py-3 font-semibold hover:border-ink">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className={primaryButton}>
            {submitting ? "Adding…" : "Add seats"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
