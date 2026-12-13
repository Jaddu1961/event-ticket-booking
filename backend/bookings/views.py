"""Booking API views (thin: validate input, call the service, shape the response)."""
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Booking
from .serializers import BookRequestSerializer, BookingSerializer
from .services import book_tickets, cancel_booking


class BookTicketsView(APIView):
    """POST /api/events/:id/book - body: {"tickets": 2}."""

    def post(self, request, event_id):
        serializer = BookRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = book_tickets(request.user, event_id, serializer.validated_data["tickets"])
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class MyBookingsView(generics.ListAPIView):
    """GET /api/bookings/me - the logged-in user's bookings, newest first."""

    serializer_class = BookingSerializer
    pagination_class = None

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related("event")


class CancelBookingView(APIView):
    """POST /api/bookings/:id/cancel."""

    def post(self, request, booking_id):
        booking = cancel_booking(request.user, booking_id)
        return Response(BookingSerializer(booking).data)
