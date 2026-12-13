"""Tests for the `seed_events` management command (demo data for development)."""
from datetime import timedelta
from io import StringIO
from zoneinfo import ZoneInfo

import pytest
from django.core.management import call_command
from django.utils import timezone

from events.models import Event


def run_seed():
    out = StringIO()
    call_command("seed_events", stdout=out)
    return out.getvalue()


@pytest.mark.django_db
def test_seed_creates_sample_events():
    run_seed()

    assert Event.objects.count() >= 8


@pytest.mark.django_db
def test_seeded_events_are_all_upcoming_with_valid_categories():
    run_seed()

    for event in Event.objects.all():
        assert event.date_time > timezone.now()
        assert event.category in Event.Category.values
        assert event.ticket_price > 0


@pytest.mark.django_db
def test_seed_covers_every_category_a_sold_out_and_a_low_seat_event():
    run_seed()

    assert set(Event.objects.values_list("category", flat=True)) == set(Event.Category.values)
    assert Event.objects.filter(seats_available=0).exists()
    assert Event.objects.filter(seats_available__gt=0, seats_available__lte=10).exists()


@pytest.mark.django_db
def test_seed_is_safe_to_run_twice():
    run_seed()
    first = Event.objects.count()

    output = run_seed()

    assert Event.objects.count() == first
    assert "0 new" in output


@pytest.mark.django_db
def test_seed_does_not_overwrite_existing_events(make_event):
    make_event(code="HLF26", name="My own edit", seats_available=3)

    run_seed()

    event = Event.objects.get(code="HLF26")
    assert event.name == "My own edit"
    assert event.seats_available == 3


@pytest.mark.django_db
def test_seeded_events_start_at_sensible_hours_in_india():
    run_seed()

    ist = ZoneInfo("Asia/Kolkata")
    for event in Event.objects.all():
        assert 5 <= event.date_time.astimezone(ist).hour <= 22, event.code


@pytest.mark.django_db
def test_refresh_times_moves_old_sample_events_to_the_future_without_other_changes():
    run_seed()
    event = Event.objects.get(code="HLF26")
    event.name = "Renamed by admin"
    event.date_time = timezone.now() - timedelta(days=3)
    event.save()

    call_command("seed_events", "--refresh-times", stdout=StringIO())

    event.refresh_from_db()
    assert event.date_time > timezone.now()
    assert event.name == "Renamed by admin"


@pytest.mark.django_db
def test_without_the_flag_existing_event_times_are_left_alone():
    run_seed()
    event = Event.objects.get(code="HLF26")
    old = timezone.now() - timedelta(days=3)
    event.date_time = old
    event.save()

    run_seed()

    event.refresh_from_db()
    assert event.date_time == old
