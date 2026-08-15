from django.contrib import admin

from .models import Stock


@admin.register(Stock)
class StockAdmin(admin.ModelAdmin):
    list_display = (
        "symbol",
        "name",
        "exchange",
        "sector",
        "current_price",
        "is_active",
        "updated_at",
    )

    search_fields = (
        "symbol",
        "name",
        "sector",
    )

    list_filter = (
        "exchange",
        "sector",
        "is_active",
    )

    ordering = (
        "symbol",
    )