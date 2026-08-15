from rest_framework import serializers

from .models import Stock


class StockSerializer(serializers.ModelSerializer):
    change = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        read_only=True,
    )

    change_percent = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True,
    )

    class Meta:
        model = Stock

        fields = (
            "id",
            "symbol",
            "name",
            "exchange",
            "sector",
            "current_price",
            "previous_close",
            "day_high",
            "day_low",
            "change",
            "change_percent",
            "updated_at",
        )