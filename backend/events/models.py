"""Event model."""
from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models
from django.utils import timezone


class Event(models.Model):
    """A ticketed event that users can book seats for."""

    class Category(models.TextChoices):
        CONCERT = "concert", "Concert"
        CONFERENCE = "conference", "Conference"
        SPORTS = "sports", "Sports"
        THEATRE = "theatre", "Theatre"

    # Human-readable unique identifier (e.g. "ROCK2026"), separate from the DB id.
    code = models.CharField(max_length=30, unique=True)
    name = models.CharField(max_length=200)
    venue = models.CharField(max_length=200)
    category = models.CharField(max_length=20, choices=Category.choices)
    date_time = models.DateTimeField()
    ticket_price = models.DecimalField(
        max_digits=10, decimal_places=2, validators=[MinValueValidator(Decimal("0"))]
    )
    seats_available = models.PositiveIntegerField()

    class Meta:
        ordering = ["date_time"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"

    @property
    def has_started(self) -> bool:
        """True once the event's start time has passed (no booking/cancelling then)."""
        return self.date_time <= timezone.now()
