"""Tests for GET /api/events (upcoming events)."""
from datetime import timedelta

import pytest
from django.utils import timezone

URL = "/api/events"


@pytest.mark.django_db
def test_list_requires_authentication(anon_client):
    assert anon_client.get(URL).status_code == 401


@pytest.mark.django_db
def test_list_returns_only_upcoming_events(user_client, make_event):
    make_event(code="FUTURE", date_time=timezone.now() + timedelta(days=2))
    make_event(code="PAST", date_time=timezone.now() - timedelta(days=2))

    response = user_client.get(URL)

    assert response.status_code == 200
    assert [e["code"] for e in response.data] == ["FUTURE"]


@pytest.mark.django_db
def test_list_is_ordered_soonest_first(user_client, make_event):
    make_event(code="LATER", date_time=timezone.now() + timedelta(days=10))
    make_event(code="SOON", date_time=timezone.now() + timedelta(days=1))

    response = user_client.get(URL)

    assert [e["code"] for e in response.data] == ["SOON", "LATER"]


@pytest.mark.django_db
def test_list_exposes_all_event_fields(user_client, make_event):
    make_event(code="FULL1")

    event = user_client.get(URL).data[0]

    for field in (
        "id", "code", "name", "venue", "category",
        "date_time", "ticket_price", "seats_available", "has_started",
    ):
        assert field in event


@pytest.mark.django_db
def test_list_is_empty_when_no_events(user_client):
    response = user_client.get(URL)

    assert response.status_code == 200
    assert response.data == []
