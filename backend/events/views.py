"""Events API views."""
from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from .exceptions import EventHasBookings
from .filters import apply_event_filters
from .models import Event
from .permissions import IsAdminOrReadOnly
from .serializers import AddSeatsSerializer, EventSerializer
from .services import add_seats


def upcoming_events():
    """Events that have not started yet, soonest first."""
    return Event.objects.filter(date_time__gt=timezone.now()).order_by("date_time")


class EventListCreateView(generics.ListCreateAPIView):
    """GET /api/events (upcoming events) and POST /api/events (admin: create)."""

    serializer_class = EventSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        return upcoming_events()


class EventSearchView(generics.ListAPIView):
    """GET /api/events/search - filter upcoming events by name, venue, category, dates, price."""

    serializer_class = EventSerializer
    permission_classes = [IsAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        return apply_event_filters(upcoming_events(), self.request.query_params)


class EventDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET / PUT / PATCH / DELETE /api/events/:id (writes are admin only)."""

    serializer_class = EventSerializer
    permission_classes = [IsAdminOrReadOnly]
    queryset = Event.objects.all()

    def perform_destroy(self, instance):
        """Refuse to delete events that have bookings (history must be preserved)."""
        try:
            instance.delete()
        except ProtectedError:
            raise EventHasBookings()


class AddSeatsView(APIView):
    """POST /api/events/:id/add-seats (admin only) - body: {"seats": 50}."""

    permission_classes = [IsAdminOrReadOnly]

    def post(self, request, pk):
        # IsAdminOrReadOnly treats POST as a write, so only admins reach this point.
        event = get_object_or_404(Event, pk=pk)
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = add_seats(event, serializer.validated_data["seats"])
        return Response(EventSerializer(event).data)
