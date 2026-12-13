"""Search filtering for events, kept out of the view so it is easy to test and extend."""
from decimal import Decimal, InvalidOperation

from django.utils.dateparse import parse_date
from rest_framework.exceptions import ValidationError

from .models import Event


def _parse_price(raw: str, field: str, errors: dict):
    try:
        value = Decimal(raw)
    except InvalidOperation:
        errors[field] = "Enter a valid number."
        return None
    if value < 0:
        errors[field] = "Price cannot be negative."
        return None
    return value


def _parse_date(raw: str, field: str, errors: dict):
    parsed = parse_date(raw) if raw else None
    if parsed is None:
        errors[field] = "Enter a valid date in YYYY-MM-DD format."
    return parsed


def apply_event_filters(queryset, params):
    """Narrow `queryset` using query-string `params`. Raises ValidationError on bad input."""
    errors: dict = {}

    if name := params.get("name"):
        queryset = queryset.filter(name__icontains=name)
    if venue := params.get("venue"):
        queryset = queryset.filter(venue__icontains=venue)

    if category := params.get("category"):
        category = category.lower()
        if category not in Event.Category.values:
            errors["category"] = f"Choose one of: {', '.join(Event.Category.values)}."
        else:
            queryset = queryset.filter(category=category)

    date_from = _parse_date(params["date_from"], "date_from", errors) if "date_from" in params else None
    date_to = _parse_date(params["date_to"], "date_to", errors) if "date_to" in params else None
    if date_from and date_to and date_from > date_to:
        errors["date_from"] = "date_from cannot be after date_to."
    if date_from:
        queryset = queryset.filter(date_time__date__gte=date_from)
    if date_to:
        queryset = queryset.filter(date_time__date__lte=date_to)

    min_price = _parse_price(params["min_price"], "min_price", errors) if "min_price" in params else None
    max_price = _parse_price(params["max_price"], "max_price", errors) if "max_price" in params else None
    if min_price is not None and max_price is not None and min_price > max_price:
        errors["min_price"] = "min_price cannot be greater than max_price."
    if min_price is not None:
        queryset = queryset.filter(ticket_price__gte=min_price)
    if max_price is not None:
        queryset = queryset.filter(ticket_price__lte=max_price)

    if errors:
        raise ValidationError(errors)
    return queryset
