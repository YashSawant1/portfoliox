from decimal import Decimal

from django.conf import settings
from django.db import models
from django.utils import timezone

from market.models import Stock


class Portfolio(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="portfolio",
    )

    name = models.CharField(
        max_length=100,
        default="My Portfolio",
    )

    # Total virtual cash currently owned.
    cash_balance = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("100000.00"),
    )

    # Portion of cash locked by pending LIMIT BUY orders.
    reserved_cash = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("0.00"),
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return f"{self.user.email} - {self.name}"

    @property
    def available_cash(self):
        value = (
            self.cash_balance
            - self.reserved_cash
        )

        return max(
            value,
            Decimal("0.00"),
        )


class Order(models.Model):
    BUY = "BUY"
    SELL = "SELL"

    SIDE_CHOICES = [
        (BUY, "Buy"),
        (SELL, "Sell"),
    ]

    MARKET = "MARKET"
    LIMIT = "LIMIT"

    ORDER_TYPE_CHOICES = [
        (MARKET, "Market"),
        (LIMIT, "Limit"),
    ]

    PENDING = "PENDING"
    EXECUTED = "EXECUTED"
    EXPIRED = "EXPIRED"
    CANCELLED = "CANCELLED"

    STATUS_CHOICES = [
        (PENDING, "Pending"),
        (EXECUTED, "Executed"),
        (EXPIRED, "Expired"),
        (CANCELLED, "Cancelled"),
    ]

    portfolio = models.ForeignKey(
        Portfolio,
        on_delete=models.CASCADE,
        related_name="orders",
    )

    stock = models.ForeignKey(
        Stock,
        on_delete=models.PROTECT,
        related_name="orders",
    )

    side = models.CharField(
        max_length=4,
        choices=SIDE_CHOICES,
    )

    order_type = models.CharField(
        max_length=10,
        choices=ORDER_TYPE_CHOICES,
        default=MARKET,
    )

    quantity = models.PositiveIntegerField()

    # Only applicable to LIMIT orders.
    limit_price = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=True,
        blank=True,
    )

    # Actual simulated execution LTP.
    execution_price = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=True,
        blank=True,
    )

    # Cash reserved for pending LIMIT BUY.
    reserved_amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=Decimal("0.00"),
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=PENDING,
        db_index=True,
    )

    created_at = models.DateTimeField(
        default=timezone.now,
        editable=False,
    )

    executed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    expires_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    class Meta:
        ordering = [
            "-created_at",
        ]

    def __str__(self):
        return (
            f"{self.side} "
            f"{self.quantity} "
            f"{self.stock.symbol} "
            f"({self.status})"
        )