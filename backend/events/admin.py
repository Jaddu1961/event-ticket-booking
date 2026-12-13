from django.contrib import admin

from .models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "venue", "category", "date_time", "ticket_price", "seats_available")
    search_fields = ("code", "name", "venue")
    list_filter = ("category",)
