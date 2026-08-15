from rest_framework import serializers

from decimal import Decimal

from market.models import Stock

from .models import (
    Portfolio,
    Order,
)


class PortfolioSerializer(
    serializers.ModelSerializer
):
    available_cash = (
        serializers.DecimalField(
            max_digits=14,
            decimal_places=2,
            read_only=True,
        )
    )

    class Meta:
        model = Portfolio

        fields = (
            "id",
            "name",
            "cash_balance",
            "reserved_cash",
            "available_cash",
            "created_at",
            "updated_at",
        )

        read_only_fields = (
            "id",
            "cash_balance",
            "reserved_cash",
            "available_cash",
            "created_at",
            "updated_at",
        )


class OrderSerializer(
    serializers.ModelSerializer
):
    symbol = serializers.CharField(
        source="stock.symbol",
        read_only=True,
    )

    stock_name = serializers.CharField(
        source="stock.name",
        read_only=True,
    )

    class Meta:
        model = Order

        fields = (
            "id",
            "stock",
            "symbol",
            "stock_name",

            "side",
            "order_type",
            "quantity",

            "limit_price",
            "execution_price",
            "reserved_amount",

            "status",

            "created_at",
            "executed_at",
            "expires_at",
        )

        read_only_fields = (
            "id",
            "symbol",
            "stock_name",
            "execution_price",
            "reserved_amount",
            "status",
            "created_at",
            "executed_at",
            "expires_at",
        )


class CreateOrderSerializer(
    serializers.Serializer
):
    stock = (
        serializers
        .PrimaryKeyRelatedField(
            queryset=(
                Stock.objects.filter(
                    is_active=True
                )
            )
        )
    )

    side = serializers.ChoiceField(
        choices=Order.SIDE_CHOICES,
    )

    quantity = serializers.IntegerField(
        min_value=1,
    )

    order_type = (
        serializers.ChoiceField(
            choices=(
                Order.ORDER_TYPE_CHOICES
            ),
            default=Order.MARKET,
        )
    )

    limit_price = (
        serializers.DecimalField(
            max_digits=14,
            decimal_places=2,
            required=False,
            allow_null=True,
            min_value=Decimal("0.01"),

        )
    )

    def validate(self, attrs):
        order_type = attrs.get(
            "order_type"
        )

        limit_price = attrs.get(
            "limit_price"
        )

        if (
            order_type
            == Order.LIMIT
            and limit_price is None
        ):
            raise (
                serializers
                .ValidationError({
                    "limit_price":
                        (
                            "Limit price is "
                            "required for a "
                            "limit order."
                        )
                })
            )

        if (
            order_type
            == Order.MARKET
        ):
            attrs[
                "limit_price"
            ] = None

        return attrs