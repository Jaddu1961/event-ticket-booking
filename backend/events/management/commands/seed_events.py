"""Load sample events for development and screenshots.

Usage:  python manage.py seed_events [--refresh-times]

Safe to run repeatedly: events are matched by code and existing ones are left alone,
so edits (and seat counts affected by bookings) are never overwritten.
`--refresh-times` additionally moves the start time of existing sample events back into
the future (nothing else is changed), useful when the demo data has gone stale.
"""
from datetime import timedelta
from zoneinfo import ZoneInfo

from django.core.management.base import BaseCommand
from django.utils import timezone

from events.models import Event

# Sample start times are written as wall-clock times in India (IST).
SAMPLE_TZ = ZoneInfo("Asia/Kolkata")

# (code, name, venue, category, days from now, hour, minute, price, seats)
SAMPLE_EVENTS = [
    ("HLF26", "Harbour Lights Festival", "Marine Arena", "concert", 5, 20, 0, "2400.00", 120),
    ("JAZZ01", "Midnight Jazz Sessions", "The Blue Room", "concert", 2, 21, 30, "900.00", 40),
    ("ROCK80", "Indie Rock Throwback", "The Basement", "concert", 4, 20, 0, "650.00", 0),
    ("DEVSUM", "DevSummit India", "Convention Centre", "conference", 14, 9, 0, "3500.00", 300),
    ("AIDAY1", "Applied AI Day", "Innovation Hub", "conference", 21, 10, 0, "1800.00", 150),
    ("DERBY1", "City Derby: Lions vs Hawks", "Riverside Stadium", "sports", 9, 19, 30, "1200.00", 500),
    ("MARA10", "Sunrise Half Marathon", "Lakeside Promenade", "sports", 30, 5, 30, "600.00", 250),
    ("HAMLET", "Hamlet, Reimagined", "Grand Theatre", "theatre", 7, 19, 0, "750.00", 80),
    ("LAUGH1", "Stand-up Saturdays", "The Laugh Loft", "theatre", 3, 21, 0, "500.00", 8),
    ("OPERA1", "An Evening at the Opera", "Grand Theatre", "theatre", 45, 18, 30, "2200.00", 60),
]


class Command(BaseCommand):
    help = "Create sample events (existing events with the same code are left untouched)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--refresh-times",
            action="store_true",
            help="Also move existing sample events to fresh upcoming start times.",
        )

    def handle(self, *args, **options):
        now = timezone.now().astimezone(SAMPLE_TZ)
        created = 0
        for code, name, venue, category, days, hour, minute, price, seats in SAMPLE_EVENTS:
            starts_at = (now + timedelta(days=days)).replace(hour=hour, minute=minute, second=0, microsecond=0)
            event, was_created = Event.objects.get_or_create(
                code=code,
                defaults={
                    "name": name,
                    "venue": venue,
                    "category": category,
                    "date_time": starts_at,
                    "ticket_price": price,
                    "seats_available": seats,
                },
            )
            created += was_created
            if options["refresh_times"] and not was_created:
                Event.objects.filter(pk=event.pk).update(date_time=starts_at)

        self.stdout.write(self.style.SUCCESS(f"Seeded events: {created} new, {len(SAMPLE_EVENTS) - created} already existed."))
