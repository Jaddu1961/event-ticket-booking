"""Tests for POST /api/auth/login and JWT-protected access."""
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

User = get_user_model()
URL = "/api/auth/login"
PASSWORD = "Str0ng!Pass123"


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def user(db):
    return User.objects.create_user("alice", "alice@example.com", PASSWORD)


@pytest.fixture
def admin(db):
    return User.objects.create_user("boss", "boss@example.com", PASSWORD, is_staff=True)


@pytest.mark.django_db
def test_login_returns_access_and_refresh_tokens(client, user):
    response = client.post(URL, {"username": "alice", "password": PASSWORD}, format="json")

    assert response.status_code == 200
    assert response.data["access"]
    assert response.data["refresh"]


@pytest.mark.django_db
def test_login_response_includes_user_info_with_role(client, user, admin):
    normal = client.post(URL, {"username": "alice", "password": PASSWORD}, format="json")
    boss = client.post(URL, {"username": "boss", "password": PASSWORD}, format="json")

    assert normal.data["user"]["username"] == "alice"
    assert normal.data["user"]["is_admin"] is False
    assert boss.data["user"]["is_admin"] is True


@pytest.mark.django_db
def test_login_rejects_wrong_password(client, user):
    response = client.post(URL, {"username": "alice", "password": "wrong"}, format="json")

    assert response.status_code == 401
    assert "access" not in response.data


@pytest.mark.django_db
def test_login_rejects_unknown_user(client):
    response = client.post(URL, {"username": "ghost", "password": PASSWORD}, format="json")

    assert response.status_code == 401


@pytest.mark.django_db
def test_login_requires_both_fields(client):
    response = client.post(URL, {"username": "alice"}, format="json")

    assert response.status_code == 400


@pytest.mark.django_db
def test_token_can_authenticate_a_protected_request(client, user):
    """Proves the JWT we hand out is actually accepted by DRF's authentication."""
    from rest_framework.permissions import IsAuthenticated
    from rest_framework.response import Response
    from rest_framework.views import APIView

    token = client.post(URL, {"username": "alice", "password": PASSWORD}, format="json").data["access"]

    class Probe(APIView):
        permission_classes = [IsAuthenticated]

        def get(self, request):
            return Response({"who": request.user.username})

    from rest_framework.test import APIRequestFactory

    factory = APIRequestFactory()
    anonymous = Probe.as_view()(factory.get("/probe"))
    authed = Probe.as_view()(factory.get("/probe", HTTP_AUTHORIZATION=f"Bearer {token}"))

    assert anonymous.status_code == 401
    assert authed.status_code == 200
    assert authed.data["who"] == "alice"
