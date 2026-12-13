"""Reusable serializer fields."""
from rest_framework import serializers


class PositiveWholeNumberField(serializers.IntegerField):
    """An integer >= 1 with a clear, consistent error message.

    Rejects 0, negatives, decimals (1.5), text, booleans and null.
    `noun` is used in the message, e.g. "Tickets must be a whole number of at least 1."
    """

    def __init__(self, noun: str, **kwargs):
        message = f"{noun.capitalize()} must be a whole number of at least 1."
        kwargs.setdefault("min_value", 1)
        kwargs["error_messages"] = {
            "invalid": message,
            "min_value": message,
            "null": message,
            "max_string_length": message,
        }
        super().__init__(**kwargs)
