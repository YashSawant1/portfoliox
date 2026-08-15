from django.contrib import admin

from .models import (
    Portfolio,
    Order,
)


@admin.register(Portfolio)
class PortfolioAdmin(
    admin.ModelAdmin
):
    list_display = (
        "id",
        "user",
        "name",
        "created_at",
    )

    search_fields = (
        "user__email",
        "name",
    )


@admin.register(Order)
class OrderAdmin(
    admin.ModelAdmin
):
    list_display = (
        "id",
        "portfolio",
        "stock",
        "side",
        "quantity",
        "execution_price",
        "status",
        "executed_at",
    )

    list_filter = (
        "side",
        "status",
        "stock__exchange",
    )

    search_fields = (
        "portfolio__user__email",
        "stock__symbol",
        "stock__name",
    )

    readonly_fields = (
        "execution_price",
        "executed_at",
    )