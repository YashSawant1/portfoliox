from django.urls import path

from .views import (
    PortfolioView,
    OrderListCreateView,
    OrderCancelView,
    HoldingsView,
    DashboardView,
)


urlpatterns = [
    path(
        "portfolio/",
        PortfolioView.as_view(),
        name="portfolio",
    ),

    path(
        "orders/",
        OrderListCreateView.as_view(),
        name="orders",
    ),

    path(
        "orders/<int:pk>/cancel/",
        OrderCancelView.as_view(),
        name="cancel-order",
    ),

    path(
        "holdings/",
        HoldingsView.as_view(),
        name="holdings",
    ),

    path(
        "dashboard/",
        DashboardView.as_view(),
        name="dashboard",
    ),
]