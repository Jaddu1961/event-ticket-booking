from rest_framework import status
from rest_framework.exceptions import APIException


class BookingRuleViolation(APIException):
    """A business rule (event started, already cancelled, ...) prevents the action."""

    status_code = status.HTTP_400_BAD_REQUEST
    default_detail = "This action is not allowed."
    default_code = "booking_rule_violation"
