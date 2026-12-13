import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cancelBooking, fetchMyBookings } from "../api/bookings";
import { errorMessage } from "../api/client";
import BookingCard from "../components/BookingCard";
import ConfirmDialog from "../components/ConfirmDialog";
import { primaryButton } from "../components/ui";

/** The logged-in user's bookings, with cancellation where the rules allow it. */
export default function MyBookingsPage() {
  const [bookings, setBookings] = useState(null); // null = loading
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [target, setTarget] = useState(null); // booking being cancelled
  const [busy, setBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setBookings(null);
    setError("");
    fetchMyBookings()
      .then((data) => !cancelled && setBookings(data))
      .catch((err) => {
        if (cancelled) return;
        setError(errorMessage(err));
        setBookings([]);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  function askToCancel(booking) {
    setCancelError("");
    setTarget(booking);
  }

  async function confirmCancel() {
    setBusy(true);
    setCancelError("");
    try {
      const updated = await cancelBooking(target.id);
      // Swap in the server's version so the card reflects the new status immediately.
      setBookings((list) => list.map((b) => (b.id === updated.id ? updated : b)));
      setNotice(
        `Booking cancelled. Your ${updated.tickets} ${updated.tickets === 1 ? "ticket was" : "tickets were"} released.`,
      );
      setTarget(null);
    } catch (err) {
      setCancelError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const count = bookings?.length ?? 0;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">My bookings</h1>
        {bookings !== null && !error && count > 0 && (
          <p className="text-lg text-muted">
            {count} {count === 1 ? "booking" : "bookings"}
          </p>
        )}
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

      {bookings === null && <p className="text-muted">Loading your bookings…</p>}

      {bookings !== null && !error && count === 0 && (
        <div className="space-y-4 rounded-2xl border border-dashed border-line px-6 py-12 text-center">
          <p className="font-display text-2xl font-bold">No bookings yet</p>
          <p className="text-muted">When you book tickets they will show up here.</p>
          <Link to="/" className={primaryButton}>
            Browse events
          </Link>
        </div>
      )}

      {count > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          {bookings.map((booking) => (
            <BookingCard key={booking.id} booking={booking} onCancel={askToCancel} />
          ))}
        </div>
      )}

      {target && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Your ${target.tickets} ${target.tickets === 1 ? "ticket" : "tickets"} for ${target.event.name} will be released for other people to book.`}
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          busy={busy}
          error={cancelError}
          onConfirm={confirmCancel}
          onCancel={() => setTarget(null)}
        />
      )}
    </div>
  );
}
