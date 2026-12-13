"""Event serializer with the unique-code business rule."""
from rest_framework import serializers

from .fields import PositiveWholeNumberField
from .models import Event


class EventSerializer(serializers.ModelSerializer):
    has_started = serializers.BooleanField(read_only=True)

    class Meta:
        model = Event
        fields = (
            "id", "code", "name", "venue", "category",
            "date_time", "ticket_price", "seats_available", "has_started",
        )
        read_only_fields = ("id", "has_started")
        # We run our own (case-insensitive) uniqueness check in validate_code.
        extra_kwargs = {"code": {"validators": []}}

    def validate_code(self, value: str) -> str:
        """Normalise the code, then reject it if another event already uses it."""
        value = value.strip().upper()

        clash = Event.objects.filter(code__iexact=value)
        if self.instance is not None:
            clash = clash.exclude(pk=self.instance.pk)  # an event may keep its own code
        if clash.exists():
            raise serializers.ValidationError(f"An event with code '{value}' already exists.")
        return value


class AddSeatsSerializer(serializers.Serializer):
    """Request body for POST /api/events/:id/add-seats."""

    seats = PositiveWholeNumberField("seats")
