from django.db import models


class Stock(models.Model):
    EXCHANGE_CHOICES = [
        ("NSE", "NSE"),
        ("BSE", "BSE"),
    ]

    symbol = models.CharField(
        max_length=20,
        unique=True,
        db_index=True,
    )

    name = models.CharField(
        max_length=200,
    )

    exchange = models.CharField(
        max_length=10,
        choices=EXCHANGE_CHOICES,
        default="NSE",
    )

    sector = models.CharField(
        max_length=100,
        blank=True,
    )

    current_price = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        default=0,
    )

    previous_close = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=True,
        blank=True,
    )

    day_high = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=True,
        blank=True,
    )

    day_low = models.DecimalField(
        max_digits=14,
        decimal_places=2,
        null=True,
        blank=True,
    )

    is_active = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["symbol"]

    def __str__(self):
        return f"{self.symbol} - {self.name}"

    @property
    def change(self):
        if self.previous_close is None:
            return 0

        return self.current_price - self.previous_close

    @property
    def change_percent(self):
        if not self.previous_close:
            return 0

        return (
            (self.current_price - self.previous_close)
            / self.previous_close
        ) * 100