"""Tests for POST /api/events/:id/add-seats (admin only)."""
import pytest


def url(event_id):
    return f"/api/events/{event_id}/add-seats"


@pytest.mark.django_db
def test_admin_can_add_seats(admin_client, make_event):
    event = make_event(seats_available=100)

    response = admin_client.post(url(event.id), {"seats": 50}, format="json")

    assert response.status_code == 200
    assert response.data["seats_available"] == 150
    event.refresh_from_db()
    assert event.seats_available == 150


@pytest.mark.django_db
def test_regular_user_cannot_add_seats(user_client, make_event):
    event = make_event(seats_available=100)

    response = user_client.post(url(event.id), {"seats": 50}, format="json")

    assert response.status_code == 403
    event.refresh_from_db()
    assert event.seats_available == 100


@pytest.mark.django_db
def test_anonymous_cannot_add_seats(anon_client, make_event):
    event = make_event()

    assert anon_client.post(url(event.id), {"seats": 5}, format="json").status_code == 401


@pytest.mark.django_db
@pytest.mark.parametrize("bad", [0, -5, 1.5, "abc", None, True])
def test_invalid_seat_count_is_rejected(admin_client, make_event, bad):
    event = make_event(seats_available=100)

    response = admin_client.post(url(event.id), {"seats": bad}, format="json")

    assert response.status_code == 400
    assert "seats" in response.data
    event.refresh_from_db()
    assert event.seats_available == 100


@pytest.mark.django_db
def test_missing_seat_count_is_rejected(admin_client, make_event):
    event = make_event()

    response = admin_client.post(url(event.id), {}, format="json")

    assert response.status_code == 400
    assert "seats" in response.data


@pytest.mark.django_db
def test_add_seats_to_unknown_event_returns_404(admin_client):
    assert admin_client.post(url(9999), {"seats": 5}, format="json").status_code == 404


@pytest.mark.django_db
def test_adding_seats_reopens_a_sold_out_event_for_booking(admin_client, user_client, make_event):
    event = make_event(seats_available=0)
    assert user_client.post(f"/api/events/{event.id}/book", {"tickets": 1}, format="json").status_code == 400

    admin_client.post(url(event.id), {"seats": 2}, format="json")

    assert user_client.post(f"/api/events/{event.id}/book", {"tickets": 1}, format="json").status_code == 201
