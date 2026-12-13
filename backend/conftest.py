"""Shared pytest fixtures used across all apps."""
from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

User = get_user_model()
PASSWORD = "Str0ng!Pass123"


@pytest.fixture
def anon_client():
    """API client with no credentials."""
    return APIClient()


def _client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def user(db):
    return User.objects.create_user("alice", "alice@example.com", PASSWORD)


@pytest.fixture
def admin_user(db):
    return User.objects.create_user("boss", "boss@example.com", PASSWORD, is_staff=True)


@pytest.fixture
def user_client(user):
    """Client authenticated as a regular user."""
    return _client_for(user)


@pytest.fixture
def admin_client(admin_user):
    """Client authenticated as an admin."""
    return _client_for(admin_user)


@pytest.fixture
def make_event(db):
    """Factory: create an Event with sensible defaults, override anything you need."""
    from events.models import Event

    counter = {"n": 0}

    def _make(**overrides):
        counter["n"] += 1
        defaults = {
            "code": f"EVT{counter['n']:03d}",
            "name": f"Event {counter['n']}",
            "venue": "Main Hall",
            "category": "concert",
            "date_time": timezone.now() + timedelta(days=7),
            "ticket_price": "500.00",
            "seats_available": 100,
        }
        defaults.update(overrides)
        return Event.objects.create(**defaults)

    return _make


@pytest.fixture
def make_booking(db):
    """Factory: create a Booking row directly (does NOT touch event seats)."""
    from decimal import Decimal

    from bookings.models import Booking

    def _make(user, event, tickets=1, status="confirmed"):
        return Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            total_price=Decimal(str(event.ticket_price)) * tickets,
            status=status,
        )

    return _make


@pytest.fixture
def other_user(db):
    return User.objects.create_user("bob", "bob@example.com", PASSWORD)


@pytest.fixture
def other_client(other_user):
    return _client_for(other_user)
