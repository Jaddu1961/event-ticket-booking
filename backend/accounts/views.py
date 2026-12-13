"""Auth API views."""
from rest_framework import generics, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView

from .serializers import LoginSerializer, RegisterSerializer


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register - create a new user account."""

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]
    authentication_classes: list = []


class LoginView(TokenObtainPairView):
    """POST /api/auth/login - exchange credentials for JWT access/refresh tokens."""

    serializer_class = LoginSerializer
    permission_classes = [AllowAny]
    authentication_classes: list = []
