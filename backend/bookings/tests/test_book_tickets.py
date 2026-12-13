"""Tests for POST /api/events/:id/book."""
from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from bookings.models import Booking


def url(event_id):
    return f"/api/events/{event_id}/book"


@pytest.mark.django_db
def test_user_can_book_tickets(user_client, user, make_event):
    event = make_event(ticket_price="250.00", seats_available=10)

    response = user_client.post(url(event.id), {"tickets": 2}, format="json")

    assert response.status_code == 201
    booking = Booking.objects.get()
    assert booking.user == user
    assert booking.event == event
    assert booking.tickets == 2
    assert booking.status == "confirmed"


@pytest.mark.django_db
def test_booking_reduces_seats_available(user_client, make_event):
    event = make_event(seats_available=10)

    user_client.post(url(event.id), {"tickets": 3}, format="json")

    event.refresh_from_db()
    assert event.seats_available == 7


@pytest.mark.django_db
def test_total_price_is_ticket_price_times_tickets(user_client, make_event):
    event = make_event(ticket_price="199.99")

    response = user_client.post(url(event.id), {"tickets": 3}, format="json")

    assert Decimal(response.data["total_price"]) == Decimal("599.97")
    assert Booking.objects.get().total_price == Decimal("599.97")


@pytest.mark.django_db
def test_booking_keeps_the_price_at_time_of_booking(user_client, make_event):
    event = make_event(ticket_price="100.00")
    user_client.post(url(event.id), {"tickets": 2}, format="json")

    event.ticket_price = Decimal("900.00")
    event.save()

    assert Booking.objects.get().total_price == Decimal("200.00")


@pytest.mark.django_db
def test_response_contains_booking_details(user_client, make_event):
    event = make_event(code="ROCK")

    data = user_client.post(url(event.id), {"tickets": 1}, format="json").data

    for field in ("id", "event", "tickets", "total_price", "booked_at", "status", "can_cancel"):
        assert field in data
    assert data["event"]["code"] == "ROCK"
    assert data["status"] == "confirmed"
    assert data["can_cancel"] is True


@pytest.mark.django_db
def test_multiple_bookings_accumulate(user_client, other_client, make_event):
    event = make_event(seats_available=10)

    user_client.post(url(event.id), {"tickets": 4}, format="json")
    other_client.post(url(event.id), {"tickets": 5}, format="json")

    event.refresh_from_db()
    assert event.seats_available == 1
    assert Booking.objects.count() == 2


@pytest.mark.django_db
def test_booking_requires_authentication(anon_client, make_event):
    event = make_event()

    response = anon_client.post(url(event.id), {"tickets": 1}, format="json")

    assert response.status_code == 401


@pytest.mark.django_db
def test_booking_unknown_event_returns_404(user_client):
    response = user_client.post(url(9999), {"tickets": 1}, format="json")

    assert response.status_code == 404


@pytest.mark.django_db
@pytest.mark.parametrize("bad", [0, -1, 1.5, "abc", None, True, ""])
def test_invalid_ticket_count_is_rejected_and_seats_unchanged(user_client, make_event, bad):
    event = make_event(seats_available=10)

    response = user_client.post(url(event.id), {"tickets": bad}, format="json")

    assert response.status_code == 400
    assert "tickets" in response.data
    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.count() == 0


@pytest.mark.django_db
def test_missing_ticket_count_is_rejected(user_client, make_event):
    event = make_event(seats_available=10)

    response = user_client.post(url(event.id), {}, format="json")

    assert response.status_code == 400
    assert "tickets" in response.data


@pytest.mark.django_db
def test_cannot_book_more_tickets_than_seats_available(user_client, make_event):
    event = make_event(seats_available=5)

    response = user_client.post(url(event.id), {"tickets": 6}, format="json")

    assert response.status_code == 400
    assert "5" in str(response.data["tickets"][0])
    event.refresh_from_db()
    assert event.seats_available == 5
    assert Booking.objects.count() == 0


@pytest.mark.django_db
def test_can_book_exactly_the_remaining_seats_then_event_is_sold_out(user_client, other_client, make_event):
    event = make_event(seats_available=2)

    first = user_client.post(url(event.id), {"tickets": 2}, format="json")
    second = other_client.post(url(event.id), {"tickets": 1}, format="json")

    assert first.status_code == 201
    event.refresh_from_db()
    assert event.seats_available == 0
    assert second.status_code == 400
    assert "sold out" in str(second.data["tickets"][0]).lower()


@pytest.mark.django_db
def test_cannot_book_an_event_that_has_already_started(user_client, make_event):
    event = make_event(date_time=timezone.now() - timedelta(minutes=5), seats_available=10)

    response = user_client.post(url(event.id), {"tickets": 1}, format="json")

    assert response.status_code == 400
    assert "started" in str(response.data["detail"]).lower()
    event.refresh_from_db()
    assert event.seats_available == 10
    assert Booking.objects.count() == 0
