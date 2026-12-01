from hashlib import md5

from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.contrib.auth.signals import user_logged_in
from django.dispatch import receiver
from django.db import models
from posthog import identify_context


class User(AbstractUser):
    company_name = models.CharField(max_length=200, blank=True)
    email_verified_at = models.DateTimeField(null=True, blank=True)

    # Stripe customer ID for billing
    stripe_customer_id = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.username

    def avatar_url(self, size=128):
        digest = md5(self.email.lower().encode('utf-8')).hexdigest()
        return f'https://www.gravatar.com/avatar/{digest}?d=identicon&s={size}'

    def get_active_subscription(self):
        return self.subscriptions.filter(status='active').first()

    def is_subscribed(self):
        return self.subscriptions.filter(status='active').exists()

    def get_plan(self):
        sub = self.get_active_subscription()
        return sub.plan if sub else None

    def is_email_verified(self):
        return self.email_verified_at is not None


@receiver(user_logged_in)
def identify_posthog_user(sender, request, user, **kwargs):
    """Identify the active PostHog request context after Django authenticates a user."""
    if user is None or user.pk is None:
        return

    user_id = str(user.pk)
    identify_context(user_id)

    client = settings.POSTHOG_MW_CLIENT
    if client:
        client.set(
            distinct_id=user_id,
            properties={
                'email': user.email,
                'username': user.username,
                'company_name': user.company_name,
                'is_staff': user.is_staff,
                'email_verified': user.is_email_verified(),
            },
        )
