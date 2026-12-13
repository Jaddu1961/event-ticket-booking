import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../api/client";
import { fetchEvents } from "../api/events";
import BookingDialog from "../components/BookingDialog";
import EventCard from "../components/EventCard";
import SearchFilters from "../components/SearchFilters";
import { primaryButton } from "../components/ui";

/** Home page: search/filter upcoming events and book tickets. */
export default function EventsPage() {
  const [filters, setFilters] = useState({});
  const [filtersKey, setFiltersKey] = useState(0); // remount the filter form to reset it
  const [events, setEvents] = useState(null); // null = loading
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false; // ignore out-of-order responses
    setEvents(null);
    setError("");
    fetchEvents(filters)
      .then((data) => !cancelled && setEvents(data))
      .catch((err) => {
        if (cancelled) return;
        setError(errorMessage(err));
        setEvents([]);
      });
    return () => {
      cancelled = true;
    };
  }, [filters, reloadToken]);

  const filtering = Object.keys(filters).length > 0;

  function showAll() {
    setFilters({});
    setFiltersKey((k) => k + 1);
  }

  function closeDialog(refresh) {
    setSelected(null);
    if (refresh) reload();
  }

  const count = events?.length ?? 0;
  const summary = filtering
    ? `${count} ${count === 1 ? "event" : "events"} found`
    : `${count} upcoming ${count === 1 ? "event" : "events"}`;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">What’s on</h1>
        {events !== null && !error && <p className="text-lg text-muted">{summary}</p>}
      </header>

      <SearchFilters key={filtersKey} onSearch={setFilters} />

      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-4 rounded-xl bg-danger/10 px-5 py-4 text-danger">
          <p className="flex-1 font-medium">{error}</p>
          <button type="button" onClick={reload} className="rounded-full border border-danger px-4 py-1.5 text-sm font-semibold hover:bg-danger/10">
            Try again
          </button>
        </div>
      )}

      {events === null && <p className="text-muted">Loading events…</p>}

      {events !== null && !error && events.length === 0 && (
        <div className="space-y-4 rounded-2xl border border-dashed border-line px-6 py-12 text-center">
          <p className="font-display text-2xl font-bold">
            {filtering ? "No events match your search" : "No upcoming events yet"}
          </p>
          <p className="text-muted">
            {filtering ? "Try different words or remove a filter." : "Check back soon for new events."}
          </p>
          {filtering && (
            <button type="button" onClick={showAll} className={primaryButton}>
              Show all events
            </button>
          )}
        </div>
      )}

      {events !== null && events.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelected} />
          ))}
        </div>
      )}

      {selected && <BookingDialog event={selected} onClose={closeDialog} />}
    </div>
  );
}
