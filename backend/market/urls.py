from django.urls import path

from .views import (
    MarketTickView,
    StockDetailView,
    StockListView,
    StockRefreshView,
)


urlpatterns = [
    path(
        "stocks/",
        StockListView.as_view(),
        name="stock-list",
    ),

    path(
        "stocks/<int:pk>/",
        StockDetailView.as_view(),
        name="stock-detail",
    ),

    path(
        "stocks/<int:pk>/refresh/",
        StockRefreshView.as_view(),
        name="stock-refresh",
    ),

    path(
        "tick/",
        MarketTickView.as_view(),
        name="market-tick",
    ),
]