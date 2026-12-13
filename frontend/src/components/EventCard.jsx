import { availability, categoryInfo } from "../utils/events";
import { formatEventDate, formatPrice } from "../utils/format";
import Ticket from "./Ticket";

/** One event as a ticket: details on the left, price and Book button on the stub. */
export default function EventCard({ event, onBook }) {
  const category = categoryInfo(event.category);
  const status = availability(event);

  return (
    <Ticket
      color={category.color}
      main={
        <>
          <p className="text-sm font-semibold" style={{ color: category.color }}>
            {category.label}
          </p>
          <h2 className="font-display text-2xl font-bold leading-tight">{event.name}</h2>
          <div className="space-y-0.5 text-sm">
            <p className="font-semibold">{event.venue}</p>
            <p className="text-muted">
              <time dateTime={event.date_time}>{formatEventDate(event.date_time)}</time>
            </p>
          </div>
        </>
      }
      stub={
        <>
          <div>
            <p className="font-display text-3xl font-bold leading-none">{formatPrice(event.ticket_price)}</p>
            <p className="mt-1 text-sm text-white/85">per ticket</p>
          </div>
          <div className="flex flex-col items-end gap-2 sm:items-center">
            {status.canBook && (
              <p className={`text-sm font-semibold ${status.state === "low" ? "rounded-full bg-white px-2.5 py-0.5 text-danger" : ""}`}>
                {status.label}
              </p>
            )}
            <button
              type="button"
              disabled={!status.canBook}
              aria-label={status.canBook ? `Book ${event.name}` : undefined}
              onClick={() => onBook(event)}
              className="rounded-full bg-white px-5 py-2 text-sm font-bold text-ink transition-colors hover:bg-paper disabled:cursor-not-allowed disabled:bg-white/25 disabled:text-white"
            >
              {status.canBook ? "Book" : status.label}
            </button>
          </div>
        </>
      }
    />
  );
}
