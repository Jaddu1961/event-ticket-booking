"""Unit tests for the Event model."""
from datetime import timedelta

import pytest
from django.db import IntegrityError
from django.utils import timezone


@pytest.mark.django_db
def test_str_shows_code_and_name(make_event):
    event = make_event(code="ROCK1", name="Rock Night")

    assert str(event) == "ROCK1 - Rock Night"


@pytest.mark.django_db
def test_has_started_is_false_for_future_event(make_event):
    event = make_event(date_time=timezone.now() + timedelta(hours=1))

    assert event.has_started is False


@pytest.mark.django_db
def test_has_started_is_true_for_past_event(make_event):
    event = make_event(date_time=timezone.now() - timedelta(minutes=1))

    assert event.has_started is True


@pytest.mark.django_db
def test_event_code_is_unique_at_database_level(make_event):
    make_event(code="DUP")

    with pytest.raises(IntegrityError):
        make_event(code="DUP")
