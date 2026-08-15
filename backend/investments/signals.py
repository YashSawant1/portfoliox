from django.conf import settings
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Portfolio


@receiver(
    post_save,
    sender=settings.AUTH_USER_MODEL,
)
def create_investor_portfolio(
    sender,
    instance,
    created,
    **kwargs,
):
    if created:
        Portfolio.objects.get_or_create(
            user=instance,
            defaults={
                "name": "My Portfolio",
                "cash_balance": 100000.00,
            },
        )