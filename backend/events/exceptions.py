from rest_framework import status
from rest_framework.exceptions import APIException


class EventHasBookings(APIException):
    status_code = status.HTTP_409_CONFLICT
    default_detail = "This event has bookings and cannot be deleted."
    default_code = "event_has_bookings"
