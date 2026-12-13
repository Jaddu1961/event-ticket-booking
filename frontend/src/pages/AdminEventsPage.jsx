import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../api/client";
import { deleteEvent, fetchEvents } from "../api/events";
import AddSeatsDialog from "../components/AddSeatsDialog";
import ConfirmDialog from "../components/ConfirmDialog";
import EventFormDialog from "../components/EventFormDialog";
import { primaryButton } from "../components/ui";
import { categoryInfo } from "../utils/events";
import { formatEventDate, formatPrice } from "../utils/format";

const rowButton =
  "rounded-full border border-line px-3.5 py-1.5 text-sm font-semibold hover:border-ink";

/** Admin screen: add, edit and delete events, and add seats. */
export default function AdminEventsPage() {
  const [events, setEvents] = useState(null); // null = loading
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [dialog, setDialog] = useState(null); // { kind: "form" | "seats" | "delete", event }
  const [notice, setNotice] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setEvents(null);
    setError("");
    fetchEvents()
      .then((data) => !cancelled && setEvents(data))
      .catch((err) => {
        if (cancelled) return;
        setError(errorMessage(err));
        setEvents([]);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const closeDialog = () => setDialog(null);

  function finish(message) {
    setNotice(message);
    setDialog(null);
    reload();
  }

  async function confirmDelete() {
    setDeleteBusy(true);
    setDeleteError("");
    try {
      await deleteEvent(dialog.event.id);
      finish("Event deleted.");
    } catch (err) {
      setDeleteError(errorMessage(err));
    } finally {
      setDeleteBusy(false);
    }
  }

  const count = events?.length ?? 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Manage events</h1>
          {events !== null && !error && (
            <p className="text-lg text-muted">
              {count} upcoming {count === 1 ? "event" : "events"}. Events that have started are not listed.
            </p>
          )}
        </div>
        <button type="button" className={primaryButton} onClick={() => setDialog({ kind: "form", event: null })}>
          Add event
        </button>
      </header>

      {notice && (
        <p role="status" className="rounded-xl bg-mint/12 px-5 py-3 font-medium text-mint-deep">
          {notice}
        </p>
      )}

      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-4 rounded-xl bg-danger/10 px-5 py-4 text-danger">
          <p className="flex-1 font-medium">{error}</p>
          <button type="button" onClick={reload} className="rounded-full border border-danger px-4 py-1.5 text-sm font-semibold hover:bg-danger/10">
            Try again
          </button>
        </div>
      )}

      {events === null && <p className="text-muted">Loading events…</p>}

      {events !== null && !error && count === 0 && (
        <div className="space-y-2 rounded-2xl border border-dashed border-line px-6 py-12 text-center">
          <p className="font-display text-2xl font-bold">No upcoming events</p>
          <p className="text-muted">Use Add event to create the first one.</p>
        </div>
      )}

      {count > 0 && (
        <ul className="space-y-4">
          {events.map((event) => {
            const category = categoryInfo(event.category);
            return (
              <li
                key={event.id}
                className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    <span style={{ color: category.color }}>{category.label}</span>
                    <span className="rounded-md bg-paper px-2 py-0.5 font-semibold text-muted">{event.code}</span>
                  </p>
                  <h2 className="font-display text-xl font-bold">{event.name}</h2>
                  <p className="text-sm text-muted">
                    {event.venue}, {formatEventDate(event.date_time)}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-3 text-sm font-semibold">
                    <span>{formatPrice(event.ticket_price)} per ticket</span>
                    {event.seats_available === 0 ? (
                      <span className="text-danger">Sold out</span>
                    ) : (
                      <span>
                        {event.seats_available} {event.seats_available === 1 ? "seat" : "seats"}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={rowButton} aria-label={`Edit ${event.name}`} onClick={() => setDialog({ kind: "form", event })}>
                    Edit
                  </button>
                  <button type="button" className={rowButton} aria-label={`Add seats to ${event.name}`} onClick={() => setDialog({ kind: "seats", event })}>
                    Add seats
                  </button>
                  <button
                    type="button"
                    className={`${rowButton} text-danger hover:border-danger`}
                    aria-label={`Delete ${event.name}`}
                    onClick={() => {
                      setDeleteError("");
                      setDialog({ kind: "delete", event });
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {dialog?.kind === "form" && (
        <EventFormDialog
          event={dialog.event}
          onClose={closeDialog}
          onSaved={(saved, action) => finish(action === "created" ? "Event added." : "Event updated.")}
        />
      )}
      {dialog?.kind === "seats" && (
        <AddSeatsDialog
          event={dialog.event}
          onClose={closeDialog}
          onSaved={(updated, added) =>
            finish(`Added ${added} ${added === 1 ? "seat" : "seats"} to ${dialog.event.name}.`)
          }
        />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Delete this event?"
          message={`${dialog.event.name} will be removed permanently. Events that already have bookings cannot be deleted.`}
          confirmLabel="Yes, delete event"
          cancelLabel="Keep event"
          busy={deleteBusy}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={closeDialog}
        />
      )}
    </div>
  );
}
