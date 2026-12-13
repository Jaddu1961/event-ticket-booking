"""Permissions for the events API."""
from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsAdminOrReadOnly(BasePermission):
    """Any authenticated user may read; only admins (is_staff) may write."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated):
            return False  # -> 401 for anonymous requests
        if request.method in SAFE_METHODS:
            return True
        return user.is_admin
