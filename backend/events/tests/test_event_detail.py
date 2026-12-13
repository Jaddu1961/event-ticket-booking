"""Tests for GET / PUT / PATCH / DELETE /api/events/:id."""
from datetime import timedelta

import pytest
from django.utils import timezone

from events.models import Event


def url(event_id):
    return f"/api/events/{event_id}"


def full_payload(**overrides):
    data = {
        "code": "UPDATED1",
        "name": "Updated Name",
        "venue": "New Venue",
        "category": "sports",
        "date_time": (timezone.now() + timedelta(days=20)).isoformat(),
        "ticket_price": "999.00",
        "seats_available": 50,
    }
    data.update(overrides)
    return data


# ---- GET ----
@pytest.mark.django_db
def test_get_event_by_id(user_client, make_event):
    event = make_event(code="ONE")

    response = user_client.get(url(event.id))

    assert response.status_code == 200
    assert response.data["code"] == "ONE"


@pytest.mark.django_db
def test_get_unknown_event_returns_404(user_client):
    assert user_client.get(url(9999)).status_code == 404


@pytest.mark.django_db
def test_get_event_requires_authentication(anon_client, make_event):
    event = make_event()

    assert anon_client.get(url(event.id)).status_code == 401


# ---- PUT ----
@pytest.mark.django_db
def test_admin_can_update_event(admin_client, make_event):
    event = make_event(code="OLD")

    response = admin_client.put(url(event.id), full_payload(), format="json")

    assert response.status_code == 200
    event.refresh_from_db()
    assert event.code == "UPDATED1"
    assert event.name == "Updated Name"
    assert event.seats_available == 50


@pytest.mark.django_db
def test_update_can_keep_the_events_own_code(admin_client, make_event):
    event = make_event(code="KEEP")

    response = admin_client.put(url(event.id), full_payload(code="KEEP"), format="json")

    assert response.status_code == 200


@pytest.mark.django_db
def test_update_to_another_events_code_is_rejected(admin_client, make_event):
    make_event(code="TAKEN")
    event = make_event(code="MINE")

    response = admin_client.put(url(event.id), full_payload(code="TAKEN"), format="json")

    assert response.status_code == 400
    assert "already exists" in str(response.data["code"][0])
    event.refresh_from_db()
    assert event.code == "MINE"


@pytest.mark.django_db
def test_admin_can_partially_update_with_patch(admin_client, make_event):
    event = make_event(name="Before")

    response = admin_client.patch(url(event.id), {"name": "After"}, format="json")

    assert response.status_code == 200
    event.refresh_from_db()
    assert event.name == "After"


@pytest.mark.django_db
def test_regular_user_cannot_update_event(user_client, make_event):
    event = make_event(name="Before")

    response = user_client.put(url(event.id), full_payload(), format="json")

    assert response.status_code == 403
    event.refresh_from_db()
    assert event.name == "Before"


@pytest.mark.django_db
def test_update_unknown_event_returns_404(admin_client):
    assert admin_client.put(url(9999), full_payload(), format="json").status_code == 404


# ---- DELETE ----
@pytest.mark.django_db
def test_admin_can_delete_event(admin_client, make_event):
    event = make_event()

    response = admin_client.delete(url(event.id))

    assert response.status_code == 204
    assert not Event.objects.filter(id=event.id).exists()


@pytest.mark.django_db
def test_regular_user_cannot_delete_event(user_client, make_event):
    event = make_event()

    response = user_client.delete(url(event.id))

    assert response.status_code == 403
    assert Event.objects.filter(id=event.id).exists()


@pytest.mark.django_db
def test_delete_unknown_event_returns_404(admin_client):
    assert admin_client.delete(url(9999)).status_code == 404
