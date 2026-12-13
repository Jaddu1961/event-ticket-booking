"""Business operations on events that go beyond plain CRUD."""
from django.db import transaction
from django.db.models import F

from .models import Event


@transaction.atomic
def add_seats(event: Event, seats: int) -> Event:
    """Increase an event's available seats by `seats` (must already be validated >= 1).

    Uses an atomic SQL UPDATE so concurrent bookings cannot overwrite the change.
    """
    Event.objects.filter(pk=event.pk).update(seats_available=F("seats_available") + seats)
    event.refresh_from_db()
    return event
