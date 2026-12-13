"""Tests for GET /api/events/search."""
from datetime import timedelta

import pytest
from django.utils import timezone

URL = "/api/events/search"


def codes(response):
    return sorted(e["code"] for e in response.data)


def days(n):
    return timezone.now() + timedelta(days=n)


@pytest.mark.django_db
def test_search_requires_authentication(anon_client):
    assert anon_client.get(URL).status_code == 401


@pytest.mark.django_db
def test_search_without_filters_returns_all_upcoming(user_client, make_event):
    make_event(code="A")
    make_event(code="B")
    make_event(code="OLD", date_time=days(-3))

    response = user_client.get(URL)

    assert codes(response) == ["A", "B"]


@pytest.mark.django_db
def test_search_by_name_is_partial_and_case_insensitive(user_client, make_event):
    make_event(code="A", name="Summer Jazz Festival")
    make_event(code="B", name="Tech Summit")

    response = user_client.get(URL, {"name": "jazz"})

    assert codes(response) == ["A"]


@pytest.mark.django_db
def test_search_by_venue(user_client, make_event):
    make_event(code="A", venue="Royal Opera House")
    make_event(code="B", venue="City Stadium")

    response = user_client.get(URL, {"venue": "stadium"})

    assert codes(response) == ["B"]


@pytest.mark.django_db
def test_search_by_category(user_client, make_event):
    make_event(code="A", category="sports")
    make_event(code="B", category="theatre")

    response = user_client.get(URL, {"category": "sports"})

    assert codes(response) == ["A"]


@pytest.mark.django_db
def test_search_with_unknown_category_is_rejected(user_client):
    response = user_client.get(URL, {"category": "circus"})

    assert response.status_code == 400
    assert "category" in response.data


@pytest.mark.django_db
def test_search_by_date_range_is_inclusive(user_client, make_event):
    make_event(code="IN", date_time=days(5))
    make_event(code="TOO_EARLY", date_time=days(1))
    make_event(code="TOO_LATE", date_time=days(20))

    response = user_client.get(
        URL,
        {"date_from": days(4).date().isoformat(), "date_to": days(6).date().isoformat()},
    )

    assert codes(response) == ["IN"]


@pytest.mark.django_db
def test_search_with_only_date_from(user_client, make_event):
    make_event(code="SOON", date_time=days(2))
    make_event(code="LATER", date_time=days(30))

    response = user_client.get(URL, {"date_from": days(10).date().isoformat()})

    assert codes(response) == ["LATER"]


@pytest.mark.django_db
def test_search_with_invalid_date_is_rejected(user_client):
    response = user_client.get(URL, {"date_from": "not-a-date"})

    assert response.status_code == 400
    assert "date_from" in response.data


@pytest.mark.django_db
def test_search_with_date_from_after_date_to_is_rejected(user_client):
    response = user_client.get(
        URL, {"date_from": days(10).date().isoformat(), "date_to": days(2).date().isoformat()}
    )

    assert response.status_code == 400


@pytest.mark.django_db
def test_search_by_price_range_is_inclusive(user_client, make_event):
    make_event(code="CHEAP", ticket_price="100.00")
    make_event(code="MID", ticket_price="500.00")
    make_event(code="PRICEY", ticket_price="2000.00")

    response = user_client.get(URL, {"min_price": "100", "max_price": "500"})

    assert codes(response) == ["CHEAP", "MID"]


@pytest.mark.django_db
def test_search_with_invalid_price_is_rejected(user_client):
    response = user_client.get(URL, {"min_price": "abc"})

    assert response.status_code == 400
    assert "min_price" in response.data


@pytest.mark.django_db
def test_search_with_min_price_above_max_price_is_rejected(user_client):
    response = user_client.get(URL, {"min_price": "900", "max_price": "100"})

    assert response.status_code == 400


@pytest.mark.django_db
def test_search_combines_filters(user_client, make_event):
    make_event(code="HIT", name="Rock Fest", category="concert", ticket_price="300.00")
    make_event(code="WRONG_CAT", name="Rock Fest", category="sports", ticket_price="300.00")
    make_event(code="WRONG_PRICE", name="Rock Fest", category="concert", ticket_price="9000.00")

    response = user_client.get(URL, {"name": "rock", "category": "concert", "max_price": "500"})

    assert codes(response) == ["HIT"]


@pytest.mark.django_db
def test_search_with_no_match_returns_empty_list(user_client, make_event):
    make_event(name="Something")

    response = user_client.get(URL, {"name": "zzz"})

    assert response.status_code == 200
    assert response.data == []


@pytest.mark.django_db
def test_search_with_negative_price_is_rejected(user_client):
    response = user_client.get(URL, {"max_price": "-5"})

    assert response.status_code == 400
    assert "max_price" in response.data
