import { useState } from "react";
import { errorMessage, fieldErrors } from "../api/client";
import { createEvent, updateEvent } from "../api/events";
import { fromDateTimeLocal, toDateTimeLocal } from "../utils/datetime";
import { CATEGORIES } from "../utils/events";
import FormField from "./FormField";
import Modal from "./Modal";
import { primaryButton, textInput } from "./ui";

function initialValues(event) {
  if (!event) {
    return { code: "", name: "", venue: "", category: "concert", date_time: "", ticket_price: "", seats_available: "" };
  }
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    date_time: toDateTimeLocal(event.date_time),
    ticket_price: String(event.ticket_price),
    seats_available: String(event.seats_available),
  };
}

function validate(v) {
  const errors = {};
  if (!v.code.trim()) errors.code = "Enter an event code.";
  if (!v.name.trim()) errors.name = "Enter a name.";
  if (!v.venue.trim()) errors.venue = "Enter a venue.";
  if (!v.date_time) errors.date_time = "Choose a date and time.";

  if (v.ticket_price.trim() === "") errors.ticket_price = "Enter a ticket price.";
  else if (!(Number(v.ticket_price) >= 0)) errors.ticket_price = "Price must be 0 or more.";

  if (v.seats_available.trim() === "") errors.seats_available = "Enter the number of seats.";
  else if (!/^\d+$/.test(v.seats_available.trim())) errors.seats_available = "Seats must be a whole number, 0 or more.";
  return errors;
}

/**
 * Admin form to create (event = null) or edit an event.
 * `onSaved(savedEvent, "created" | "updated")` runs after the server accepts it.
 */
export default function EventFormDialog({ event = null, onClose, onSaved }) {
  const editing = event !== null;
  const [values, setValues] = useState(() => initialValues(event));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      code: values.code.trim(),
      name: values.name.trim(),
      venue: values.venue.trim(),
      category: values.category,
      date_time: fromDateTimeLocal(values.date_time),
      ticket_price: values.ticket_price.trim(),
      seats_available: Number(values.seats_available),
    };

    setSubmitting(true);
    try {
      const saved = editing ? await updateEvent(event.id, payload) : await createEvent(payload);
      onSaved(saved, editing ? "updated" : "created");
    } catch (err) {
      const fromServer = fieldErrors(err);
      setErrors(fromServer);
      if (Object.keys(fromServer).length === 0) setFormError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <Modal labelledBy="event-form-title" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <h2 id="event-form-title" className="font-display text-3xl font-bold leading-tight">
          {editing ? "Edit event" : "Add event"}
        </h2>

        {formError && (
          <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            {formError}
          </p>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="ev-code" label="Event code" value={values.code} onChange={update("code")} error={errors.code} hint="Unique, e.g. ROCK2026" />
          <div className="space-y-1.5">
            <label htmlFor="ev-category" className="block text-sm font-semibold">
              Category
            </label>
            <select id="ev-category" className={textInput} value={values.category} onChange={update("category")}>
              {CATEGORIES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            {errors.category && <p className="text-sm font-medium text-danger">{errors.category}</p>}
          </div>
        </div>

        <FormField id="ev-name" label="Name" value={values.name} onChange={update("name")} error={errors.name} />
        <FormField id="ev-venue" label="Venue" value={values.venue} onChange={update("venue")} error={errors.venue} />
        <FormField
          id="ev-date"
          label="Date and time"
          type="datetime-local"
          value={values.date_time}
          onChange={update("date_time")}
          error={errors.date_time}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            id="ev-price"
            label="Ticket price (₹)"
            type="number"
            min="0"
            step="0.01"
            value={values.ticket_price}
            onChange={update("ticket_price")}
            error={errors.ticket_price}
          />
          <FormField
            id="ev-seats"
            label="Seats available"
            type="number"
            min="0"
            step="1"
            value={values.seats_available}
            onChange={update("seats_available")}
            error={errors.seats_available}
          />
        </div>

        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="rounded-full border border-line px-6 py-3 font-semibold hover:border-ink">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className={primaryButton}>
            {submitting ? "Saving…" : editing ? "Save changes" : "Add event"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
