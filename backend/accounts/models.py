"""User model.

We define a custom user model from day one (Django strongly recommends this),
so we can extend it later without painful migrations.
"""
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    # Email is required and must be unique (case-insensitive check lives in the serializer).
    email = models.EmailField(unique=True)

    @property
    def is_admin(self) -> bool:
        """Admins are users flagged as staff. Created via `createsuperuser`/Django admin."""
        return self.is_staff
