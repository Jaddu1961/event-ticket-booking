"""Booking business logic, kept separate from the HTTP layer (single responsibility).

Both operations run inside a database transaction and lock the rows they change,
so two people cannot grab the last seat at the same time.
"""
from django.db import transaction
from django.db.models import F
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError

from events.models import Event

from .exceptions import BookingRuleViolation
from .models import Booking


@transaction.atomic
def book_tickets(user, event_id: int, tickets: int) -> Booking:
    """Reserve `tickets` seats (already validated as an int >= 1) for `user`."""
    try:
        event = Event.objects.select_for_update().get(pk=event_id)
    except Event.DoesNotExist:
        raise NotFound("Event not found.")

    if event.has_started:
        raise BookingRuleViolation("This event has already started and cannot be booked.")

    if event.seats_available == 0:
        raise ValidationError({"tickets": ["This event is sold out."]})
    if tickets > event.seats_available:
        raise ValidationError({"tickets": [f"Only {event.seats_available} seat(s) available."]})

    event.seats_available -= tickets
    event.save(update_fields=["seats_available"])

    return Booking.objects.create(
        user=user,
        event=event,
        tickets=tickets,
        total_price=event.ticket_price * tickets,  # price snapshot at booking time
    )


@transaction.atomic
def cancel_booking(user, booking_id: int) -> Booking:
    """Cancel `user`'s booking and return its tickets to the event."""
    try:
        booking = Booking.objects.select_for_update().select_related("event").get(pk=booking_id)
    except Booking.DoesNotExist:
        raise NotFound("Booking not found.")

    if booking.user_id != user.id:
        raise PermissionDenied("You can only cancel your own bookings.")
    if booking.status == Booking.Status.CANCELLED:
        raise BookingRuleViolation("This booking is already cancelled.")
    if booking.event.has_started:
        raise BookingRuleViolation("This event has already started, so the booking cannot be cancelled.")

    booking.status = Booking.Status.CANCELLED
    booking.save(update_fields=["status"])
    Event.objects.filter(pk=booking.event_id).update(seats_available=F("seats_available") + booking.tickets)
    return booking
