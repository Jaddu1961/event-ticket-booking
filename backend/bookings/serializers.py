"""Booking serializers."""
from rest_framework import serializers

from events.fields import PositiveWholeNumberField
from events.models import Event

from .models import Booking


class BookRequestSerializer(serializers.Serializer):
    """Request body for POST /api/events/:id/book."""

    tickets = PositiveWholeNumberField("tickets")


class EventSummarySerializer(serializers.ModelSerializer):
    """The few event fields a booking list needs."""

    class Meta:
        model = Event
        fields = ("id", "code", "name", "venue", "category", "date_time")


class BookingSerializer(serializers.ModelSerializer):
    event = EventSummarySerializer(read_only=True)
    # Lets the UI show/hide the Cancel button without re-implementing the rule.
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = ("id", "event", "tickets", "total_price", "booked_at", "status", "can_cancel")

    def get_can_cancel(self, booking: Booking) -> bool:
        return booking.status == Booking.Status.CONFIRMED and not booking.event.has_started
