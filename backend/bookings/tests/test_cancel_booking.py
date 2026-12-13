"""Tests for POST /api/bookings/:id/cancel."""
from datetime import timedelta

import pytest
from django.utils import timezone

from bookings.models import Booking
from events.models import Event


def book_url(event_id):
    return f"/api/events/{event_id}/book"


def cancel_url(booking_id):
    return f"/api/bookings/{booking_id}/cancel"


@pytest.fixture
def booked(user_client, make_event):
    """A user booking of 3 tickets on an event that had 10 seats (7 left)."""
    event = make_event(seats_available=10)
    response = user_client.post(book_url(event.id), {"tickets": 3}, format="json")
    return event, response.data["id"]


@pytest.mark.django_db
def test_owner_can_cancel_booking(user_client, booked):
    _, booking_id = booked

    response = user_client.post(cancel_url(booking_id))

    assert response.status_code == 200
    assert response.data["status"] == "cancelled"
    assert Booking.objects.get(id=booking_id).status == "cancelled"


@pytest.mark.django_db
def test_cancelling_returns_tickets_to_seats_available(user_client, booked):
    event, booking_id = booked
    event.refresh_from_db()
    assert event.seats_available == 7

    user_client.post(cancel_url(booking_id))

    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_cancelled_booking_can_no_longer_be_cancelled(user_client, booked):
    _, booking_id = booked
    user_client.post(cancel_url(booking_id))

    response = user_client.post(cancel_url(booking_id))

    assert response.status_code == 400
    assert "already cancelled" in str(response.data["detail"]).lower()


@pytest.mark.django_db
def test_cancelling_twice_does_not_return_seats_twice(user_client, booked):
    event, booking_id = booked
    user_client.post(cancel_url(booking_id))
    user_client.post(cancel_url(booking_id))

    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_other_users_cannot_cancel_a_booking(other_client, booked):
    event, booking_id = booked

    response = other_client.post(cancel_url(booking_id))

    assert response.status_code == 403
    assert Booking.objects.get(id=booking_id).status == "confirmed"
    event.refresh_from_db()
    assert event.seats_available == 7


@pytest.mark.django_db
def test_even_admins_cannot_cancel_someone_elses_booking(admin_client, booked):
    _, booking_id = booked

    response = admin_client.post(cancel_url(booking_id))

    assert response.status_code == 403
    assert Booking.objects.get(id=booking_id).status == "confirmed"


@pytest.mark.django_db
def test_cannot_cancel_after_the_event_has_started(user_client, booked):
    event, booking_id = booked
    Event.objects.filter(pk=event.pk).update(date_time=timezone.now() - timedelta(minutes=1))

    response = user_client.post(cancel_url(booking_id))

    assert response.status_code == 400
    assert "started" in str(response.data["detail"]).lower()
    assert Booking.objects.get(id=booking_id).status == "confirmed"
    event.refresh_from_db()
    assert event.seats_available == 7


@pytest.mark.django_db
def test_cancel_unknown_booking_returns_404(user_client):
    assert user_client.post(cancel_url(9999)).status_code == 404


@pytest.mark.django_db
def test_cancel_requires_authentication(anon_client, booked):
    _, booking_id = booked

    assert anon_client.post(cancel_url(booking_id)).status_code == 401
