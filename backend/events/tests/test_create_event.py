"""Tests for POST /api/events (admin only)."""
from datetime import timedelta

import pytest
from django.utils import timezone

from events.models import Event

URL = "/api/events"


def payload(**overrides):
    data = {
        "code": "ROCK2026",
        "name": "Rock Night",
        "venue": "City Arena",
        "category": "concert",
        "date_time": (timezone.now() + timedelta(days=30)).isoformat(),
        "ticket_price": "750.50",
        "seats_available": 200,
    }
    data.update(overrides)
    return data


@pytest.mark.django_db
def test_admin_can_create_event(admin_client):
    response = admin_client.post(URL, payload(), format="json")

    assert response.status_code == 201
    assert response.data["code"] == "ROCK2026"
    assert response.data["id"]
    assert Event.objects.count() == 1


@pytest.mark.django_db
def test_regular_user_cannot_create_event(user_client):
    response = user_client.post(URL, payload(), format="json")

    assert response.status_code == 403
    assert Event.objects.count() == 0


@pytest.mark.django_db
def test_anonymous_cannot_create_event(anon_client):
    response = anon_client.post(URL, payload(), format="json")

    assert response.status_code == 401


@pytest.mark.django_db
def test_duplicate_event_code_is_rejected_with_clear_error(admin_client, make_event):
    make_event(code="ROCK2026")

    response = admin_client.post(URL, payload(code="ROCK2026"), format="json")

    assert response.status_code == 400
    assert "already exists" in str(response.data["code"][0])
    assert Event.objects.count() == 1


@pytest.mark.django_db
def test_duplicate_event_code_check_ignores_case_and_spaces(admin_client, make_event):
    make_event(code="ROCK2026")

    response = admin_client.post(URL, payload(code="  rock2026 "), format="json")

    assert response.status_code == 400
    assert "code" in response.data


@pytest.mark.django_db
def test_event_code_is_stored_uppercase_and_trimmed(admin_client):
    response = admin_client.post(URL, payload(code="  rock2026 "), format="json")

    assert response.status_code == 201
    assert response.data["code"] == "ROCK2026"


@pytest.mark.django_db
@pytest.mark.parametrize(
    "field", ["code", "name", "venue", "category", "date_time", "ticket_price", "seats_available"]
)
def test_all_fields_are_required(admin_client, field):
    data = payload()
    del data[field]

    response = admin_client.post(URL, data, format="json")

    assert response.status_code == 400
    assert field in response.data


@pytest.mark.django_db
def test_invalid_category_is_rejected(admin_client):
    response = admin_client.post(URL, payload(category="circus"), format="json")

    assert response.status_code == 400
    assert "category" in response.data


@pytest.mark.django_db
@pytest.mark.parametrize("category", ["concert", "conference", "sports", "theatre"])
def test_all_documented_categories_are_accepted(admin_client, category):
    response = admin_client.post(URL, payload(code=f"C-{category}", category=category), format="json")

    assert response.status_code == 201


@pytest.mark.django_db
def test_negative_price_is_rejected(admin_client):
    response = admin_client.post(URL, payload(ticket_price="-1"), format="json")

    assert response.status_code == 400
    assert "ticket_price" in response.data


@pytest.mark.django_db
def test_negative_seats_are_rejected(admin_client):
    response = admin_client.post(URL, payload(seats_available=-5), format="json")

    assert response.status_code == 400
    assert "seats_available" in response.data


@pytest.mark.django_db
def test_zero_seats_is_allowed(admin_client):
    response = admin_client.post(URL, payload(seats_available=0), format="json")

    assert response.status_code == 201


@pytest.mark.django_db
def test_blank_name_is_rejected(admin_client):
    response = admin_client.post(URL, payload(name=""), format="json")

    assert response.status_code == 400
    assert "name" in response.data


@pytest.mark.django_db
def test_whitespace_only_code_is_rejected(admin_client):
    response = admin_client.post(URL, payload(code="   "), format="json")

    assert response.status_code == 400
    assert "code" in response.data
