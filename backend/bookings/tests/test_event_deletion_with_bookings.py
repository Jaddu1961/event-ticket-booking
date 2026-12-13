"""Deleting an event that has bookings must be refused (booking history is preserved)."""
import pytest

from events.models import Event


@pytest.mark.django_db
def test_cannot_delete_event_that_has_bookings(admin_client, user, make_event, make_booking):
    event = make_event()
    make_booking(user, event)

    response = admin_client.delete(f"/api/events/{event.id}")

    assert response.status_code == 409
    assert "bookings" in str(response.data["detail"]).lower()
    assert Event.objects.filter(pk=event.pk).exists()


@pytest.mark.django_db
def test_cannot_delete_event_whose_bookings_are_all_cancelled(
    admin_client, user, make_event, make_booking
):
    event = make_event()
    make_booking(user, event, status="cancelled")

    response = admin_client.delete(f"/api/events/{event.id}")

    assert response.status_code == 409
