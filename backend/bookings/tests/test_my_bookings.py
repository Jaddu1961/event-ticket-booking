"""Tests for GET /api/bookings/me."""
from datetime import timedelta

import pytest
from django.utils import timezone

URL = "/api/bookings/me"


@pytest.mark.django_db
def test_requires_authentication(anon_client):
    assert anon_client.get(URL).status_code == 401


@pytest.mark.django_db
def test_returns_empty_list_when_user_has_no_bookings(user_client):
    response = user_client.get(URL)

    assert response.status_code == 200
    assert response.data == []


@pytest.mark.django_db
def test_returns_only_the_logged_in_users_bookings(
    user_client, user, other_user, make_event, make_booking
):
    event = make_event()
    mine = make_booking(user, event)
    make_booking(other_user, event)

    response = user_client.get(URL)

    assert [b["id"] for b in response.data] == [mine.id]


@pytest.mark.django_db
def test_includes_cancelled_bookings(user_client, user, make_event, make_booking):
    make_booking(user, make_event(), status="cancelled")

    response = user_client.get(URL)

    assert [b["status"] for b in response.data] == ["cancelled"]


@pytest.mark.django_db
def test_newest_booking_comes_first(user_client, user, make_event, make_booking):
    older = make_booking(user, make_event())
    newer = make_booking(user, make_event())

    response = user_client.get(URL)

    assert [b["id"] for b in response.data] == [newer.id, older.id]


@pytest.mark.django_db
def test_booking_shows_event_summary_and_totals(user_client, user, make_event, make_booking):
    event = make_event(code="JAZZ", name="Jazz Night", venue="Blue Room", ticket_price="100.00")
    make_booking(user, event, tickets=2)

    booking = user_client.get(URL).data[0]

    assert booking["event"]["code"] == "JAZZ"
    assert booking["event"]["name"] == "Jazz Night"
    assert booking["event"]["venue"] == "Blue Room"
    assert booking["tickets"] == 2
    assert booking["total_price"] == "200.00"


@pytest.mark.django_db
def test_can_cancel_is_true_only_for_confirmed_future_bookings(
    user_client, user, make_event, make_booking
):
    future = make_booking(user, make_event(date_time=timezone.now() + timedelta(days=3)))
    started = make_booking(user, make_event(date_time=timezone.now() - timedelta(days=1)))
    cancelled = make_booking(user, make_event(), status="cancelled")

    flags = {b["id"]: b["can_cancel"] for b in user_client.get(URL).data}

    assert flags == {future.id: True, started.id: False, cancelled.id: False}
