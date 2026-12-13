"""Unit tests for the Booking model."""
import pytest

from bookings.models import Booking


@pytest.mark.django_db
def test_new_booking_defaults_to_confirmed(user, make_event, make_booking):
    booking = make_booking(user, make_event())

    assert booking.status == Booking.Status.CONFIRMED
    assert booking.booked_at is not None


@pytest.mark.django_db
def test_str_describes_the_booking(user, make_event, make_booking):
    booking = make_booking(user, make_event(code="ROCK"), tickets=3)

    assert str(booking) == f"Booking #{booking.id}: alice x3 for ROCK"
