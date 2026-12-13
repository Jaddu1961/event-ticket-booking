"""Tests for POST /api/auth/register."""
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()
URL = "/api/auth/register"

VALID = {"username": "alice", "email": "alice@example.com", "password": "Str0ng!Pass123"}


@pytest.fixture
def client():
    return APIClient()


@pytest.mark.django_db
def test_register_creates_user_and_returns_201(client):
    response = client.post(URL, VALID, format="json")

    assert response.status_code == 201
    assert response.data["username"] == "alice"
    assert User.objects.filter(username="alice").exists()


@pytest.mark.django_db
def test_register_never_returns_the_password(client):
    response = client.post(URL, VALID, format="json")

    assert "password" not in response.data


@pytest.mark.django_db
def test_register_stores_a_hashed_password(client):
    client.post(URL, VALID, format="json")

    user = User.objects.get(username="alice")
    assert user.password != VALID["password"]
    assert user.check_password(VALID["password"])


@pytest.mark.django_db
def test_registered_user_is_not_admin(client):
    # Even if a client tries to sneak in is_staff, it must be ignored.
    client.post(URL, {**VALID, "is_staff": True, "is_superuser": True}, format="json")

    user = User.objects.get(username="alice")
    assert user.is_admin is False
    assert user.is_superuser is False


@pytest.mark.django_db
def test_register_rejects_duplicate_username(client):
    client.post(URL, VALID, format="json")
    response = client.post(URL, {**VALID, "email": "other@example.com"}, format="json")

    assert response.status_code == 400
    assert "username" in response.data


@pytest.mark.django_db
def test_register_rejects_duplicate_email_case_insensitively(client):
    client.post(URL, VALID, format="json")
    response = client.post(
        URL, {**VALID, "username": "bob", "email": "ALICE@example.com"}, format="json"
    )

    assert response.status_code == 400
    assert "email" in response.data


@pytest.mark.django_db
@pytest.mark.parametrize("missing", ["username", "email", "password"])
def test_register_requires_all_fields(client, missing):
    payload = {k: v for k, v in VALID.items() if k != missing}
    response = client.post(URL, payload, format="json")

    assert response.status_code == 400
    assert missing in response.data


@pytest.mark.django_db
def test_register_rejects_invalid_email(client):
    response = client.post(URL, {**VALID, "email": "not-an-email"}, format="json")

    assert response.status_code == 400
    assert "email" in response.data


@pytest.mark.django_db
def test_register_rejects_weak_password(client):
    response = client.post(URL, {**VALID, "password": "123"}, format="json")

    assert response.status_code == 400
    assert "password" in response.data
    assert not User.objects.filter(username="alice").exists()
