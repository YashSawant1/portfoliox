from django.contrib import admin

from django.urls import (
    include,
    path,
)


urlpatterns = [

    path(
        "admin/",
        admin.site.urls,
    ),

    path(
        "api/auth/",
        include("accounts.urls"),
    ),

    path(
        "api/investments/",
        include("investments.urls"),
    ),

    path(
        "api/market/",
        include("market.urls"),
    ),
]