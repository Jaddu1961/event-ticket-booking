"""Booking model."""
from django.conf import settings
from django.db import models


class Booking(models.Model):
    """A user's reservation of tickets for an event.

    `total_price` is stored (not computed) so it keeps the ticket price that applied
    at booking time, even if the event's price is changed later.
    """

    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookings")
    # PROTECT: an event with booking history cannot be deleted.
    event = models.ForeignKey("events.Event", on_delete=models.PROTECT, related_name="bookings")
    tickets = models.PositiveIntegerField()
    total_price = models.DecimalField(max_digits=12, decimal_places=2)
    booked_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.CONFIRMED)

    class Meta:
        ordering = ["-booked_at", "-id"]

    def __str__(self) -> str:
        return f"Booking #{self.pk}: {self.user.username} x{self.tickets} for {self.event.code}"
