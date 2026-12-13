import { categoryInfo } from "../utils/events";
import { formatBookedAt, formatEventDate, formatPrice } from "../utils/format";
import Ticket from "./Ticket";

/** One booking as a ticket. Cancelled bookings are greyed out. */
export default function BookingCard({ booking, onCancel }) {
  const { event } = booking;
  const category = categoryInfo(event.category);
  const cancelled = booking.status === "cancelled";
  const confirmed = booking.status === "confirmed";

  return (
    <Ticket
      color={category.color}
      muted={cancelled}
      main={
        <div className={cancelled ? "space-y-4 opacity-60" : "space-y-4"}>
          <p className="text-sm font-semibold" style={{ color: cancelled ? undefined : category.color }}>
            {category.label}
          </p>
          <h2 className="font-display text-2xl font-bold leading-tight">{event.name}</h2>
          <div className="space-y-0.5 text-sm">
            <p className="font-semibold">{event.venue}</p>
            <p className="text-muted">
              <time dateTime={event.date_time}>{formatEventDate(event.date_time)}</time>
            </p>
          </div>
          <p className="text-sm text-muted">Booked on {formatBookedAt(booking.booked_at)}</p>
        </div>
      }
      stub={
        <>
          <div>
            <p className="font-display text-3xl font-bold leading-none">{formatPrice(booking.total_price)}</p>
            <p className="mt-1 text-sm text-white/85">
              {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2 sm:items-center">
            <p
              className={`rounded-full bg-white px-3 py-0.5 text-sm font-bold ${
                confirmed ? "text-mint-deep" : "text-muted"
              }`}
            >
              {confirmed ? "Confirmed" : "Cancelled"}
            </p>
            {booking.can_cancel ? (
              <button
                type="button"
                aria-label={`Cancel booking for ${event.name}`}
                onClick={() => onCancel(booking)}
                className="rounded-full border border-white/70 px-4 py-1.5 text-sm font-semibold hover:bg-white/15"
              >
                Cancel booking
              </button>
            ) : (
              confirmed && <p className="max-w-36 text-xs text-white/85">Cannot be cancelled after the event starts</p>
            )}
          </div>
        </>
      }
    />
  );
}
